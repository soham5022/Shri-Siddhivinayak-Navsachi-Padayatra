-- ============================================================================
-- 012_registration_sandbox.sql
-- Secure Registration Sandbox:
-- 1. Registration modes: CLOSED | TEST | LIVE (database-enforced public gate)
-- 2. Strict record_environment ('live' | 'test') isolation across participants,
--    digital_passes, attendance, distributions, and sheet_sync_jobs
-- 3. Immutable environment guard (test records can never convert to live)
-- 4. Independent atomic sequential registration IDs:
--      live -> SSNP-2027-00001
--      test -> TEST-SSNP-2027-00001
-- 5. Dedicated Google Sheets test destination (TEST_Registrations / gsheet_test_spreadsheet_id)
-- 6. Atomic clear_sandbox_test_data() strictly scoped to record_environment = 'test'
-- ============================================================================

-- 1. Event registration_mode ('CLOSED' | 'TEST' | 'LIVE')
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS registration_mode text NOT NULL DEFAULT 'CLOSED';

ALTER TABLE public.events DROP CONSTRAINT IF EXISTS chk_events_registration_mode;
ALTER TABLE public.events
  ADD CONSTRAINT chk_events_registration_mode
  CHECK (registration_mode IN ('CLOSED', 'TEST', 'LIVE'));

UPDATE public.events
SET registration_mode = CASE WHEN registration_status = 'open' THEN 'LIVE' ELSE 'CLOSED' END
WHERE registration_mode NOT IN ('CLOSED', 'TEST', 'LIVE')
   OR (registration_status = 'open' AND registration_mode <> 'LIVE');

ALTER TABLE public.events DROP CONSTRAINT IF EXISTS chk_registration_mode_public_gate;
ALTER TABLE public.events
  ADD CONSTRAINT chk_registration_mode_public_gate
  CHECK (registration_mode = 'LIVE' OR registration_status <> 'open');

-- Alphabetically ordered before 'trg_enforce_event_readiness' so mode/status normalize first
CREATE OR REPLACE FUNCTION public.sync_registration_mode_and_status()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.registration_mode = 'LIVE' THEN
      NEW.registration_status := 'open';
    ELSIF NEW.registration_status = 'open' THEN
      NEW.registration_mode := 'LIVE';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.registration_mode IS DISTINCT FROM OLD.registration_mode THEN
    IF NEW.registration_mode = 'LIVE' THEN
      NEW.registration_status := 'open';
    ELSIF NEW.registration_status = 'open' THEN
      NEW.registration_status := CASE
        WHEN OLD.registration_status = 'coming_soon' THEN 'coming_soon'
        ELSE 'closed'
      END;
    END IF;
  ELSIF NEW.registration_status IS DISTINCT FROM OLD.registration_status THEN
    IF NEW.registration_status = 'open' THEN
      NEW.registration_mode := 'LIVE';
    ELSIF OLD.registration_mode = 'LIVE' THEN
      NEW.registration_mode := 'CLOSED';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_a_sync_registration_mode ON public.events;
CREATE TRIGGER trg_a_sync_registration_mode
  BEFORE INSERT OR UPDATE OF registration_mode, registration_status ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_registration_mode_and_status();

-- 2. Sandbox Google Sheets configuration on event_settings
ALTER TABLE public.event_settings
  ADD COLUMN IF NOT EXISTS gsheet_test_spreadsheet_id text NULL,
  ADD COLUMN IF NOT EXISTS gsheet_test_worksheet_name text NOT NULL DEFAULT 'TEST_Registrations',
  ADD COLUMN IF NOT EXISTS gsheet_test_summary_worksheet text NOT NULL DEFAULT 'TEST_Event Summary';

-- 3. Strict record_environment isolation on operational tables
ALTER TABLE public.participants
  ADD COLUMN IF NOT EXISTS record_environment text NOT NULL DEFAULT 'live';
ALTER TABLE public.participants DROP CONSTRAINT IF EXISTS chk_participants_record_env;
ALTER TABLE public.participants
  ADD CONSTRAINT chk_participants_record_env CHECK (record_environment IN ('live', 'test'));

ALTER TABLE public.participants DROP CONSTRAINT IF EXISTS uq_participants_id_event_env;
ALTER TABLE public.participants
  ADD CONSTRAINT uq_participants_id_event_env UNIQUE (id, event_id, record_environment);

-- Scoped active mobile duplicate guard per (event_id, record_environment) so test entries never collide with live devotees
DROP INDEX IF EXISTS public.uq_participants_event_mobile_active;
CREATE UNIQUE INDEX uq_participants_event_mobile_active
  ON public.participants (event_id, record_environment, mobile_number)
  WHERE status <> 'cancelled';

CREATE INDEX IF NOT EXISTS idx_participants_event_env_created
  ON public.participants (event_id, record_environment, created_at DESC);

-- Prevent converting test records into live records (or vice-versa)
CREATE OR REPLACE FUNCTION app_private.prevent_participant_env_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, app_private
AS $$
BEGIN
  IF OLD.record_environment IS DISTINCT FROM NEW.record_environment THEN
    RAISE EXCEPTION 'IMMUTABLE_RECORD_ENVIRONMENT: Test records cannot be converted to live registrations.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_participant_env_change ON public.participants;
CREATE TRIGGER trg_prevent_participant_env_change
  BEFORE UPDATE OF record_environment ON public.participants
  FOR EACH ROW
  EXECUTE FUNCTION app_private.prevent_participant_env_change();

-- digital_passes environment isolation + compound FK
ALTER TABLE public.digital_passes
  ADD COLUMN IF NOT EXISTS record_environment text NOT NULL DEFAULT 'live';
ALTER TABLE public.digital_passes DROP CONSTRAINT IF EXISTS chk_passes_record_env;
ALTER TABLE public.digital_passes
  ADD CONSTRAINT chk_passes_record_env CHECK (record_environment IN ('live', 'test'));
ALTER TABLE public.digital_passes DROP CONSTRAINT IF EXISTS fk_passes_participant_env;
ALTER TABLE public.digital_passes
  ADD CONSTRAINT fk_passes_participant_env
  FOREIGN KEY (participant_id, event_id, record_environment)
  REFERENCES public.participants(id, event_id, record_environment) ON DELETE CASCADE;

-- attendance environment isolation + compound FK
ALTER TABLE public.attendance
  ADD COLUMN IF NOT EXISTS record_environment text NOT NULL DEFAULT 'live';
ALTER TABLE public.attendance DROP CONSTRAINT IF EXISTS chk_attendance_record_env;
ALTER TABLE public.attendance
  ADD CONSTRAINT chk_attendance_record_env CHECK (record_environment IN ('live', 'test'));
ALTER TABLE public.attendance DROP CONSTRAINT IF EXISTS fk_attendance_participant_env;
ALTER TABLE public.attendance
  ADD CONSTRAINT fk_attendance_participant_env
  FOREIGN KEY (participant_id, event_id, record_environment)
  REFERENCES public.participants(id, event_id, record_environment) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_attendance_event_env_time
  ON public.attendance (event_id, record_environment, checked_in_at DESC);

-- distributions environment isolation + compound FK
ALTER TABLE public.distributions
  ADD COLUMN IF NOT EXISTS record_environment text NOT NULL DEFAULT 'live';
ALTER TABLE public.distributions DROP CONSTRAINT IF EXISTS chk_distributions_record_env;
ALTER TABLE public.distributions
  ADD CONSTRAINT chk_distributions_record_env CHECK (record_environment IN ('live', 'test'));
ALTER TABLE public.distributions DROP CONSTRAINT IF EXISTS fk_distributions_participant_env;
ALTER TABLE public.distributions
  ADD CONSTRAINT fk_distributions_participant_env
  FOREIGN KEY (participant_id, event_id, record_environment)
  REFERENCES public.participants(id, event_id, record_environment) ON DELETE CASCADE;

-- Restrict non-admin volunteer RLS to 'live' records strictly
DROP POLICY IF EXISTS attendance_select_policy ON public.attendance;
CREATE POLICY attendance_select_policy ON public.attendance
  FOR SELECT TO authenticated
  USING (
    app_private.is_admin()
    OR (app_private.is_staff() AND checked_in_by = (select auth.uid()) AND record_environment = 'live')
  );

DROP POLICY IF EXISTS attendance_insert_policy ON public.attendance;
CREATE POLICY attendance_insert_policy ON public.attendance
  FOR INSERT TO authenticated
  WITH CHECK (
    app_private.is_admin()
    OR (app_private.is_staff() AND checked_in_by = (select auth.uid()) AND record_environment = 'live')
  );

DROP POLICY IF EXISTS distributions_select_policy ON public.distributions;
CREATE POLICY distributions_select_policy ON public.distributions
  FOR SELECT TO authenticated
  USING (
    app_private.is_admin()
    OR (app_private.is_staff() AND distributed_by = (select auth.uid()) AND record_environment = 'live')
  );

DROP POLICY IF EXISTS distributions_insert_policy ON public.distributions;
CREATE POLICY distributions_insert_policy ON public.distributions
  FOR INSERT TO authenticated
  WITH CHECK (
    app_private.is_admin()
    OR (app_private.is_staff() AND distributed_by = (select auth.uid()) AND record_environment = 'live')
  );

-- 4. Independent atomic sequential IDs (TEST-SSNP-2027-00001 vs SSNP-2027-00001)
CREATE TABLE IF NOT EXISTS public.registration_sequences (
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  record_environment text NOT NULL CHECK (record_environment IN ('live', 'test')),
  last_seq integer NOT NULL DEFAULT 0 CHECK (last_seq >= 0),
  PRIMARY KEY (event_id, record_environment)
);

ALTER TABLE public.registration_sequences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS reg_sequences_admin_read ON public.registration_sequences;
CREATE POLICY reg_sequences_admin_read ON public.registration_sequences
  FOR SELECT TO authenticated
  USING (app_private.is_admin());

CREATE OR REPLACE FUNCTION public.next_registration_code(
  p_event_id uuid,
  p_environment text DEFAULT 'live'
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_env text := CASE WHEN lower(trim(coalesce(p_environment, 'live'))) = 'test' THEN 'test' ELSE 'live' END;
  v_prefix text;
  v_seq integer;
BEGIN
  SELECT upper(trim(pass_code_prefix)) INTO v_prefix
  FROM public.events
  WHERE id = p_event_id;

  IF v_prefix IS NULL THEN
    RAISE EXCEPTION 'EVENT_NOT_FOUND';
  END IF;

  INSERT INTO public.registration_sequences (event_id, record_environment, last_seq)
  VALUES (p_event_id, v_env, 1)
  ON CONFLICT (event_id, record_environment)
  DO UPDATE SET last_seq = public.registration_sequences.last_seq + 1
  RETURNING last_seq INTO v_seq;

  IF v_env = 'test' THEN
    RETURN 'TEST-' || v_prefix || '-' || lpad(v_seq::text, 5, '0');
  END IF;
  RETURN v_prefix || '-' || lpad(v_seq::text, 5, '0');
END;
$$;

REVOKE ALL ON FUNCTION public.next_registration_code(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.next_registration_code(uuid, text) TO service_role;

-- 5. Isolate sheet_sync_jobs and outbox routing by record_environment
ALTER TABLE public.sheet_sync_jobs
  ADD COLUMN IF NOT EXISTS record_environment text NOT NULL DEFAULT 'live',
  ADD COLUMN IF NOT EXISTS target_worksheet text NOT NULL DEFAULT 'Registrations';

ALTER TABLE public.sheet_sync_jobs DROP CONSTRAINT IF EXISTS chk_sheet_sync_jobs_env;
ALTER TABLE public.sheet_sync_jobs
  ADD CONSTRAINT chk_sheet_sync_jobs_env CHECK (record_environment IN ('live', 'test'));

CREATE INDEX IF NOT EXISTS idx_sheet_sync_jobs_event_env
  ON public.sheet_sync_jobs (event_id, record_environment, created_at DESC);

DROP FUNCTION IF EXISTS app_private.queue_sheet_sync_job(uuid, uuid, text, text);
CREATE OR REPLACE FUNCTION app_private.queue_sheet_sync_job(
  p_event_id uuid,
  p_participant_id uuid,
  p_registration_code text,
  p_operation_type text,
  p_record_environment text DEFAULT 'live'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app_private
AS $$
DECLARE
  v_env text := CASE WHEN lower(trim(coalesce(p_record_environment, 'live'))) = 'test' THEN 'test' ELSE 'live' END;
  v_settings public.event_settings%ROWTYPE;
  v_sheet_active boolean := false;
  v_target_tab text := 'Registrations';
BEGIN
  SELECT * INTO v_settings FROM public.event_settings WHERE event_id = p_event_id;
  IF NOT FOUND OR v_settings.gsheet_enabled = false THEN
    RETURN;
  END IF;

  IF v_env = 'test' THEN
    v_sheet_active :=
      length(trim(coalesce(v_settings.gsheet_test_spreadsheet_id, ''))) > 0
      OR length(trim(coalesce(v_settings.gsheet_spreadsheet_id, ''))) > 0;
    v_target_tab := coalesce(nullif(trim(v_settings.gsheet_test_worksheet_name), ''), 'TEST_Registrations');
  ELSE
    v_sheet_active := length(trim(coalesce(v_settings.gsheet_spreadsheet_id, ''))) > 0;
    v_target_tab := coalesce(nullif(trim(v_settings.gsheet_worksheet_name), ''), 'Registrations');
  END IF;

  IF NOT v_sheet_active THEN
    RETURN;
  END IF;

  IF p_operation_type <> 'anonymize_delete' AND p_participant_id IS NOT NULL THEN
    UPDATE public.sheet_sync_jobs
    SET operation_type = CASE
          WHEN operation_type = 'upsert_registration' THEN 'upsert_registration'
          ELSE p_operation_type
        END,
        target_worksheet = v_target_tab,
        next_retry_at = now(),
        last_error = NULL
    WHERE event_id = p_event_id
      AND participant_id = p_participant_id
      AND record_environment = v_env
      AND sync_status = 'pending';

    IF FOUND THEN
      RETURN;
    END IF;
  END IF;

  INSERT INTO public.sheet_sync_jobs (
    event_id, participant_id, registration_code, operation_type, record_environment, target_worksheet, sync_status, next_retry_at
  )
  VALUES (
    p_event_id,
    CASE WHEN p_operation_type = 'anonymize_delete' THEN NULL ELSE p_participant_id END,
    p_registration_code,
    p_operation_type,
    v_env,
    v_target_tab,
    'pending',
    now()
  );
END;
$$;

REVOKE ALL ON FUNCTION app_private.queue_sheet_sync_job(uuid, uuid, text, text, text) FROM PUBLIC;

CREATE OR REPLACE FUNCTION app_private.trg_participants_sheet_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app_private
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM app_private.queue_sheet_sync_job(NEW.event_id, NEW.id, NEW.registration_code, 'upsert_registration', NEW.record_environment);
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.full_name IS DISTINCT FROM OLD.full_name
       OR NEW.mobile_number IS DISTINCT FROM OLD.mobile_number
       OR NEW.gender IS DISTINCT FROM OLD.gender
       OR NEW.age IS DISTINCT FROM OLD.age
       OR NEW.address IS DISTINCT FROM OLD.address
       OR NEW.status IS DISTINCT FROM OLD.status
       OR NEW.locality IS DISTINCT FROM OLD.locality
    THEN
      PERFORM app_private.queue_sheet_sync_job(NEW.event_id, NEW.id, NEW.registration_code, 'update_status', NEW.record_environment);
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM app_private.queue_sheet_sync_job(OLD.event_id, NULL, OLD.registration_code, 'anonymize_delete', OLD.record_environment);
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION app_private.trg_attendance_sheet_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app_private
AS $$
DECLARE
  v_row public.attendance%ROWTYPE;
  v_code text;
  v_env text;
BEGIN
  v_row := COALESCE(NEW, OLD);
  SELECT registration_code, record_environment INTO v_code, v_env
  FROM public.participants WHERE id = v_row.participant_id;
  IF v_code IS NOT NULL THEN
    PERFORM app_private.queue_sheet_sync_job(v_row.event_id, v_row.participant_id, v_code, 'update_attendance', v_env);
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION app_private.trg_distributions_sheet_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app_private
AS $$
DECLARE
  v_row public.distributions%ROWTYPE;
  v_code text;
  v_env text;
BEGIN
  v_row := COALESCE(NEW, OLD);
  SELECT registration_code, record_environment INTO v_code, v_env
  FROM public.participants WHERE id = v_row.participant_id;
  IF v_code IS NOT NULL THEN
    PERFORM app_private.queue_sheet_sync_job(v_row.event_id, v_row.participant_id, v_code, 'update_distribution', v_env);
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- 6. Atomic Test Data Cleanup (Strictly scoped to record_environment = 'test')
CREATE OR REPLACE FUNCTION public.clear_sandbox_test_data(p_event_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted_jobs integer := 0;
  v_deleted_att integer := 0;
  v_deleted_dist integer := 0;
  v_deleted_passes integer := 0;
  v_deleted_participants integer := 0;
BEGIN
  DELETE FROM public.sheet_sync_jobs
  WHERE event_id = p_event_id AND record_environment = 'test';
  GET DIAGNOSTICS v_deleted_jobs = ROW_COUNT;

  DELETE FROM public.attendance
  WHERE event_id = p_event_id AND record_environment = 'test';
  GET DIAGNOSTICS v_deleted_att = ROW_COUNT;

  DELETE FROM public.distributions
  WHERE event_id = p_event_id AND record_environment = 'test';
  GET DIAGNOSTICS v_deleted_dist = ROW_COUNT;

  DELETE FROM public.digital_passes
  WHERE event_id = p_event_id AND record_environment = 'test';
  GET DIAGNOSTICS v_deleted_passes = ROW_COUNT;

  DELETE FROM public.participants
  WHERE event_id = p_event_id AND record_environment = 'test';
  GET DIAGNOSTICS v_deleted_participants = ROW_COUNT;

  -- Clean up any anonymize_delete jobs triggered by deleting test participants
  DELETE FROM public.sheet_sync_jobs
  WHERE event_id = p_event_id AND record_environment = 'test';

  DELETE FROM public.registration_sequences
  WHERE event_id = p_event_id AND record_environment = 'test';

  RETURN jsonb_build_object(
    'deleted_participants', v_deleted_participants,
    'deleted_passes', v_deleted_passes,
    'deleted_attendance', v_deleted_att,
    'deleted_distributions', v_deleted_dist,
    'deleted_sync_jobs', v_deleted_jobs
  );
END;
$$;

REVOKE ALL ON FUNCTION public.clear_sandbox_test_data(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.clear_sandbox_test_data(uuid) TO service_role;
