-- ============================================================================
-- 008_route_references_and_google_sheets_sync.sql
-- Adds configurable map route reference fields (distance/duration/maps URL/image),
-- Google Sheets destination config per edition, transactional outbox table
-- public.sheet_sync_jobs, strict RLS, and automatic queue triggers.
-- ============================================================================

ALTER TABLE public.event_settings
  ADD COLUMN IF NOT EXISTS route_distance_km numeric(6,2) NULL DEFAULT 28.1,
  ADD COLUMN IF NOT EXISTS route_duration_mr text NULL DEFAULT 'सुमारे ६ तास २४ मिनिटे (Google Maps पायी अंदाज)',
  ADD COLUMN IF NOT EXISTS route_duration_en text NULL DEFAULT 'Approx. 6 hours 24 minutes (Google Maps walking estimate)',
  ADD COLUMN IF NOT EXISTS route_map_image_url text NULL,
  ADD COLUMN IF NOT EXISTS google_maps_url text NULL,
  ADD COLUMN IF NOT EXISTS gsheet_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS gsheet_spreadsheet_id text NULL,
  ADD COLUMN IF NOT EXISTS gsheet_worksheet_name text NOT NULL DEFAULT 'Registrations',
  ADD COLUMN IF NOT EXISTS gsheet_summary_worksheet text NOT NULL DEFAULT 'Event Summary',
  ADD COLUMN IF NOT EXISTS gsheet_last_sync_at timestamptz NULL;

-- Outbox queue table for one-way Supabase -> Google Sheets sync
CREATE TABLE IF NOT EXISTS public.sheet_sync_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  participant_id uuid NULL REFERENCES public.participants(id) ON DELETE SET NULL,
  registration_code text NOT NULL,
  operation_type text NOT NULL CHECK (
    operation_type IN (
      'upsert_registration',
      'update_status',
      'update_attendance',
      'update_distribution',
      'anonymize_delete'
    )
  ),
  sync_status text NOT NULL DEFAULT 'pending' CHECK (
    sync_status IN ('pending', 'processing', 'synced', 'failed', 'skipped')
  ),
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  last_error text NULL,
  next_retry_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz NULL
);

CREATE INDEX IF NOT EXISTS idx_sheet_sync_jobs_queue
  ON public.sheet_sync_jobs (sync_status, next_retry_at)
  WHERE sync_status IN ('pending', 'failed');

CREATE INDEX IF NOT EXISTS idx_sheet_sync_jobs_event_created
  ON public.sheet_sync_jobs (event_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sheet_sync_jobs_participant
  ON public.sheet_sync_jobs (event_id, participant_id);

-- Strict Row Level Security: Admins only (never accessible to anon or volunteers)
ALTER TABLE public.sheet_sync_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS sheet_sync_jobs_admin_all ON public.sheet_sync_jobs;
CREATE POLICY sheet_sync_jobs_admin_all ON public.sheet_sync_jobs
  FOR ALL
  TO authenticated
  USING (app_private.is_admin())
  WITH CHECK (app_private.is_admin());

-- Helper to atomically enqueue or coalesce a pending sync job
CREATE OR REPLACE FUNCTION app_private.queue_sheet_sync_job(
  p_event_id uuid,
  p_participant_id uuid,
  p_registration_code text,
  p_operation_type text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app_private
AS $$
DECLARE
  v_sheet_active boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM public.event_settings s
    WHERE s.event_id = p_event_id
      AND s.gsheet_enabled = true
      AND length(trim(coalesce(s.gsheet_spreadsheet_id, ''))) > 0
  )
  INTO v_sheet_active;

  IF NOT v_sheet_active THEN
    RETURN;
  END IF;

  -- Coalesce rapid updates while a pending upsert/status job is already queued
  IF p_operation_type <> 'anonymize_delete' AND p_participant_id IS NOT NULL THEN
    UPDATE public.sheet_sync_jobs
    SET operation_type = CASE
          WHEN operation_type = 'upsert_registration' THEN 'upsert_registration'
          ELSE p_operation_type
        END,
        next_retry_at = now(),
        last_error = NULL
    WHERE event_id = p_event_id
      AND participant_id = p_participant_id
      AND sync_status = 'pending';

    IF FOUND THEN
      RETURN;
    END IF;
  END IF;

  INSERT INTO public.sheet_sync_jobs (
    event_id, participant_id, registration_code, operation_type, sync_status, next_retry_at
  )
  VALUES (
    p_event_id,
    CASE WHEN p_operation_type = 'anonymize_delete' THEN NULL ELSE p_participant_id END,
    p_registration_code,
    p_operation_type,
    'pending',
    now()
  );
END;
$$;

REVOKE ALL ON FUNCTION app_private.queue_sheet_sync_job(uuid, uuid, text, text) FROM PUBLIC;

-- Trigger callbacks for participants, attendance, and distributions
CREATE OR REPLACE FUNCTION app_private.trg_participants_sheet_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app_private
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM app_private.queue_sheet_sync_job(NEW.event_id, NEW.id, NEW.registration_code, 'upsert_registration');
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
      PERFORM app_private.queue_sheet_sync_job(NEW.event_id, NEW.id, NEW.registration_code, 'update_status');
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM app_private.queue_sheet_sync_job(OLD.event_id, NULL, OLD.registration_code, 'anonymize_delete');
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_participants_enqueue_sheet_sync ON public.participants;
CREATE TRIGGER trg_participants_enqueue_sheet_sync
  AFTER INSERT OR UPDATE OR DELETE ON public.participants
  FOR EACH ROW
  EXECUTE FUNCTION app_private.trg_participants_sheet_sync();

CREATE OR REPLACE FUNCTION app_private.trg_attendance_sheet_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app_private
AS $$
DECLARE
  v_row public.attendance%ROWTYPE;
  v_code text;
BEGIN
  v_row := COALESCE(NEW, OLD);
  SELECT registration_code INTO v_code FROM public.participants WHERE id = v_row.participant_id;
  IF v_code IS NOT NULL THEN
    PERFORM app_private.queue_sheet_sync_job(v_row.event_id, v_row.participant_id, v_code, 'update_attendance');
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_attendance_enqueue_sheet_sync ON public.attendance;
CREATE TRIGGER trg_attendance_enqueue_sheet_sync
  AFTER INSERT OR UPDATE OR DELETE ON public.attendance
  FOR EACH ROW
  EXECUTE FUNCTION app_private.trg_attendance_sheet_sync();

CREATE OR REPLACE FUNCTION app_private.trg_distributions_sheet_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app_private
AS $$
DECLARE
  v_row public.distributions%ROWTYPE;
  v_code text;
BEGIN
  v_row := COALESCE(NEW, OLD);
  SELECT registration_code INTO v_code FROM public.participants WHERE id = v_row.participant_id;
  IF v_code IS NOT NULL THEN
    PERFORM app_private.queue_sheet_sync_job(v_row.event_id, v_row.participant_id, v_code, 'update_distribution');
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_distributions_enqueue_sheet_sync ON public.distributions;
CREATE TRIGGER trg_distributions_enqueue_sheet_sync
  AFTER INSERT OR UPDATE OR DELETE ON public.distributions
  FOR EACH ROW
  EXECUTE FUNCTION app_private.trg_distributions_sheet_sync();

-- Seed 2027 provisional map distance, walking estimate, Google Maps link, and approximate reference corridor
DO $$
DECLARE
  v_event_id uuid;
BEGIN
  SELECT id INTO v_event_id FROM public.events WHERE slug = 'padayatra-2027';
  IF v_event_id IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.event_settings
  SET
    route_distance_km = 28.1,
    route_duration_mr = 'सुमारे ६ तास २४ मिनिटे (Google Maps पायी अंदाज)',
    route_duration_en = 'Approx. 6 hours 24 minutes (Google Maps walking estimate)',
    google_maps_url = 'https://www.google.com/maps/dir/?api=1&origin=Shri+Siddhivinayak+Mandir,+Sector+5,+Airoli,+Navi+Mumbai&destination=Shree+Siddhivinayak+Ganapati+Temple,+Prabhadevi,+Mumbai&travelmode=walking',
    route_note_mr = 'संकेतासाठी Google Maps वर आधारित सुमारे २८.१ किमी (सुमारे ६ तास २४ मिनिटे पायी अंदाज) मार्ग. हे अंदाजित भौगोलिक संदर्भ आहेत; अधिकृत वेळा व अंतिम मार्ग आयोजकांच्या मंजुरीनंतर जाहीर होतील.',
    route_note_en = 'Approximate 28.1 km reference walking path (approx. 6 hours 24 minutes Google Maps walking estimate). Geographic corridor landmarks are map references only, not guaranteed event timings or rest stops.'
  WHERE event_id = v_event_id;
END $$;
