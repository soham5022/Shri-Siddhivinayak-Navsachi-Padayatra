-- ============================================================================
-- 005_roles_and_readiness.sql
-- 1. Upgrade role model to support super_admin, event_admin, and volunteer
-- 2. Enforce database-level Event Readiness checks before opening registration
-- 3. Track readiness testing timestamps in event_settings & auto-populate audit actor_role
-- ============================================================================

-- 1. Expand user_roles allowed values (migrate any legacy 'admin' -> 'super_admin')
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
UPDATE public.user_roles SET role = 'super_admin' WHERE role = 'admin';
ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_role_check CHECK (role IN ('super_admin', 'event_admin', 'volunteer'));

-- 2. Update app_private role helpers
CREATE OR REPLACE FUNCTION app_private.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, app_private
AS $$
  SELECT app_private.current_user_role() = 'super_admin';
$$;

CREATE OR REPLACE FUNCTION app_private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, app_private
AS $$
  SELECT app_private.current_user_role() IN ('super_admin', 'event_admin');
$$;

CREATE OR REPLACE FUNCTION app_private.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, app_private
AS $$
  SELECT app_private.current_user_role() IN ('super_admin', 'event_admin', 'volunteer');
$$;

GRANT EXECUTE ON FUNCTION app_private.is_super_admin() TO anon, authenticated;

-- 3. Harden sensitive role & edition boundaries:
--    * Only super_admin can create/modify/delete super_admin or event_admin roles, or delete editions.
--    * Event Admins can manage event content, participants, exports, and volunteers (via Edge Function),
--      but cannot elevate themselves or alter admin roles.
DROP POLICY IF EXISTS events_admin_insert ON public.events;
CREATE POLICY events_admin_insert ON public.events
  FOR INSERT TO authenticated
  WITH CHECK (app_private.is_super_admin());

DROP POLICY IF EXISTS events_admin_delete ON public.events;
CREATE POLICY events_admin_delete ON public.events
  FOR DELETE TO authenticated
  USING (app_private.is_super_admin());

DROP POLICY IF EXISTS profiles_admin_delete ON public.profiles;
CREATE POLICY profiles_admin_delete ON public.profiles
  FOR DELETE TO authenticated
  USING (app_private.is_super_admin());

DROP POLICY IF EXISTS user_roles_admin_insert ON public.user_roles;
CREATE POLICY user_roles_admin_insert ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (app_private.is_super_admin());

DROP POLICY IF EXISTS user_roles_admin_update ON public.user_roles;
CREATE POLICY user_roles_admin_update ON public.user_roles
  FOR UPDATE TO authenticated
  USING (app_private.is_super_admin())
  WITH CHECK (app_private.is_super_admin());

DROP POLICY IF EXISTS user_roles_admin_delete ON public.user_roles;
CREATE POLICY user_roles_admin_delete ON public.user_roles
  FOR DELETE TO authenticated
  USING (app_private.is_super_admin());

-- Update clone_event_edition to require super_admin and record actual actor_role
CREATE OR REPLACE FUNCTION public.clone_event_edition(
  p_source_event_id uuid,
  p_slug text,
  p_edition_year integer,
  p_edition_label_mr text,
  p_edition_label_en text,
  p_title_mr text,
  p_title_en text,
  p_pass_code_prefix text,
  p_copy_settings boolean DEFAULT true,
  p_copy_fields boolean DEFAULT true,
  p_copy_route boolean DEFAULT true,
  p_copy_schedule boolean DEFAULT false,
  p_copy_guidelines boolean DEFAULT true,
  p_copy_faqs boolean DEFAULT true,
  p_copy_organizers boolean DEFAULT false
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, app_private
AS $$
DECLARE
  v_new_event_id uuid;
  v_src public.events%ROWTYPE;
BEGIN
  IF NOT app_private.is_super_admin() THEN
    RAISE EXCEPTION 'Only Super Administrators can create or clone annual editions.';
  END IF;

  SELECT * INTO v_src FROM public.events WHERE id = p_source_event_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Source event edition not found.';
  END IF;

  INSERT INTO public.events (
    slug, edition_year, edition_label_mr, edition_label_en,
    title_mr, title_en, tagline_mr, tagline_en,
    event_date, date_confirmed, registration_status,
    is_published, is_current, is_archived, pass_code_prefix, created_by
  )
  VALUES (
    p_slug, p_edition_year, p_edition_label_mr, p_edition_label_en,
    p_title_mr, p_title_en, v_src.tagline_mr, v_src.tagline_en,
    NULL, false, 'coming_soon', false, false, false, p_pass_code_prefix, (select auth.uid())
  )
  RETURNING id INTO v_new_event_id;

  IF p_copy_settings THEN
    INSERT INTO public.event_settings (
      event_id, about_lead_mr, about_lead_en, about_body_mr, about_body_en,
      organizer_name_mr, organizer_name_en, organizer_desc_mr, organizer_desc_en,
      route_is_reference, route_confirmed, route_note_mr, route_note_en,
      schedule_confirmed, committee_confirmed,
      contact_location_mr, contact_location_en, contact_address_mr, contact_address_en,
      contact_phone, contact_email, whatsapp_url,
      registration_capacity, registration_notice_mr, registration_notice_en,
      privacy_notice_mr, privacy_notice_en, badge_enabled, coupon_enabled,
      pass_footer_note_mr, pass_footer_note_en
    )
    SELECT
      v_new_event_id, about_lead_mr, about_lead_en, about_body_mr, about_body_en,
      organizer_name_mr, organizer_name_en, organizer_desc_mr, organizer_desc_en,
      true, false, route_note_mr, route_note_en, false, false,
      contact_location_mr, contact_location_en, contact_address_mr, contact_address_en,
      contact_phone, contact_email, whatsapp_url,
      registration_capacity, registration_notice_mr, registration_notice_en,
      privacy_notice_mr, privacy_notice_en, badge_enabled, coupon_enabled,
      pass_footer_note_mr, pass_footer_note_en
    FROM public.event_settings WHERE event_id = p_source_event_id;
  ELSE
    INSERT INTO public.event_settings (event_id) VALUES (v_new_event_id);
  END IF;

  IF p_copy_fields THEN
    INSERT INTO public.registration_fields (
      event_id, field_key, field_type, label_mr, label_en,
      placeholder_mr, placeholder_en, help_text_mr, help_text_en,
      options, is_required, is_enabled, is_system, validation_rules, display_order
    )
    SELECT
      v_new_event_id, field_key, field_type, label_mr, label_en,
      placeholder_mr, placeholder_en, help_text_mr, help_text_en,
      options, is_required, is_enabled, is_system, validation_rules, display_order
    FROM public.registration_fields WHERE event_id = p_source_event_id;
  END IF;

  IF p_copy_route THEN
    INSERT INTO public.route_stops (
      event_id, stop_role, title_mr, title_en, locality_mr, locality_en,
      landmark_mr, landmark_en, estimated_time_mr, estimated_time_en,
      is_reference_only, is_published, display_order
    )
    SELECT
      v_new_event_id, stop_role, title_mr, title_en, locality_mr, locality_en,
      landmark_mr, landmark_en, estimated_time_mr, estimated_time_en,
      true, is_published, display_order
    FROM public.route_stops WHERE event_id = p_source_event_id;
  END IF;

  IF p_copy_schedule THEN
    INSERT INTO public.event_schedule (
      event_id, time_label_mr, time_label_en, title_mr, title_en,
      description_mr, description_en, location_mr, location_en, is_published, display_order
    )
    SELECT
      v_new_event_id, time_label_mr, time_label_en, title_mr, title_en,
      description_mr, description_en, location_mr, location_en, false, display_order
    FROM public.event_schedule WHERE event_id = p_source_event_id;
  END IF;

  IF p_copy_guidelines THEN
    INSERT INTO public.guidelines (
      event_id, category, title_mr, title_en, body_mr, body_en, is_published, display_order
    )
    SELECT
      v_new_event_id, category, title_mr, title_en, body_mr, body_en, is_published, display_order
    FROM public.guidelines WHERE event_id = p_source_event_id;
  END IF;

  IF p_copy_faqs THEN
    INSERT INTO public.faqs (
      event_id, question_mr, question_en, answer_mr, answer_en, is_published, display_order
    )
    SELECT
      v_new_event_id, question_mr, question_en, answer_mr, answer_en, is_published, display_order
    FROM public.faqs WHERE event_id = p_source_event_id;
  END IF;

  IF p_copy_organizers THEN
    INSERT INTO public.organizers (
      event_id, name_mr, name_en, designation_mr, designation_en,
      photo_url, photo_storage_path, contact_phone, is_published, display_order
    )
    SELECT
      v_new_event_id, name_mr, name_en, designation_mr, designation_en,
      photo_url, photo_storage_path, contact_phone, false, display_order
    FROM public.organizers WHERE event_id = p_source_event_id;
  END IF;

  INSERT INTO public.audit_logs (event_id, actor_id, actor_role, action, entity_type, entity_id, details)
  VALUES (
    v_new_event_id, (select auth.uid()), app_private.current_user_role(), 'edition_cloned', 'events', v_new_event_id::text,
    jsonb_build_object('source_event_id', p_source_event_id, 'edition_year', p_edition_year)
  );

  RETURN v_new_event_id;
END;
$$;

-- 4. Readiness Verification Fields on event_settings
ALTER TABLE public.event_settings
  ADD COLUMN IF NOT EXISTS registration_tested_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS qr_verification_tested_at timestamptz NULL;

-- 5. Server/DB-Level Readiness Guard:
--    Prevent accidental activation of registration_status = 'open' when essential configuration is incomplete.
CREATE OR REPLACE FUNCTION public.enforce_event_readiness_on_open()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_settings public.event_settings%ROWTYPE;
  v_core_fields_count integer;
  v_route_endpoints_count integer;
  v_missing text[] := ARRAY[]::text[];
BEGIN
  IF NEW.registration_status = 'open' AND (TG_OP = 'INSERT' OR OLD.registration_status IS DISTINCT FROM 'open') THEN
    IF NEW.is_archived = true THEN
      v_missing := array_append(v_missing, 'unarchived_edition');
    END IF;
    IF NEW.is_published = false THEN
      v_missing := array_append(v_missing, 'published_edition');
    END IF;
    IF NEW.date_confirmed = false OR NEW.event_date IS NULL THEN
      v_missing := array_append(v_missing, 'confirmed_event_date');
    END IF;

    SELECT * INTO v_settings FROM public.event_settings WHERE event_id = NEW.id;
    IF NOT FOUND THEN
      v_missing := array_append(v_missing, 'event_settings');
    ELSE
      IF v_settings.route_confirmed = false THEN
        v_missing := array_append(v_missing, 'confirmed_route');
      END IF;
      IF coalesce(trim(v_settings.organizer_name_mr), '') = '' OR coalesce(trim(v_settings.organizer_name_en), '') = '' THEN
        v_missing := array_append(v_missing, 'organizer_branding');
      END IF;
      IF coalesce(trim(v_settings.privacy_notice_mr), '') = '' OR coalesce(trim(v_settings.privacy_notice_en), '') = '' THEN
        v_missing := array_append(v_missing, 'privacy_notice');
      END IF;
      IF coalesce(trim(v_settings.contact_location_mr), '') = '' OR (coalesce(trim(v_settings.contact_phone), '') = '' AND coalesce(trim(v_settings.contact_email), '') = '') THEN
        v_missing := array_append(v_missing, 'contact_information');
      END IF;
    END IF;

    SELECT count(*) INTO v_route_endpoints_count
    FROM public.route_stops
    WHERE event_id = NEW.id AND stop_role IN ('start', 'destination') AND is_published = true;
    IF v_route_endpoints_count < 2 THEN
      v_missing := array_append(v_missing, 'route_endpoints');
    END IF;

    SELECT count(*) INTO v_core_fields_count
    FROM public.registration_fields
    WHERE event_id = NEW.id AND field_key IN ('full_name', 'mobile_number') AND is_enabled = true AND is_required = true;
    IF v_core_fields_count < 2 THEN
      v_missing := array_append(v_missing, 'registration_fields');
    END IF;

    IF array_length(v_missing, 1) > 0 THEN
      RAISE EXCEPTION 'READINESS_INCOMPLETE: Cannot open registration until essential readiness checks are complete (%).', array_to_string(v_missing, ', ');
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_event_readiness ON public.events;
CREATE TRIGGER trg_enforce_event_readiness
  BEFORE INSERT OR UPDATE OF registration_status ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_event_readiness_on_open();
