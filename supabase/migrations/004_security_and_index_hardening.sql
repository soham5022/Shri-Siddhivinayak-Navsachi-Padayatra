-- ============================================================================
-- 004_security_and_index_hardening.sql
-- Move RLS helper functions out of exposed `public` schema into `app_private`,
-- tighten explicit RPC grants, and index composite participant/event FKs.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS app_private;
REVOKE ALL ON SCHEMA app_private FROM PUBLIC;
GRANT USAGE ON SCHEMA app_private TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION app_private.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ur.role
  FROM public.user_roles ur
  JOIN public.profiles p ON p.id = ur.user_id
  WHERE ur.user_id = (select auth.uid())
    AND p.is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION app_private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, app_private
AS $$
  SELECT app_private.current_user_role() = 'admin';
$$;

CREATE OR REPLACE FUNCTION app_private.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, app_private
AS $$
  SELECT app_private.current_user_role() IN ('admin', 'volunteer');
$$;

CREATE OR REPLACE FUNCTION app_private.is_event_public(eid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.events e
    WHERE e.id = eid
      AND e.is_published = true
  );
$$;

GRANT EXECUTE ON FUNCTION app_private.current_user_role() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION app_private.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION app_private.is_staff() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION app_private.is_event_public(uuid) TO anon, authenticated;

-- Update RLS policies to reference app_private helpers so no helper functions sit in exposed `public`
DROP POLICY IF EXISTS events_select_policy ON public.events;
CREATE POLICY events_select_policy ON public.events FOR SELECT USING (is_published = true OR app_private.is_staff());
DROP POLICY IF EXISTS events_admin_insert ON public.events;
CREATE POLICY events_admin_insert ON public.events FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS events_admin_update ON public.events;
CREATE POLICY events_admin_update ON public.events FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS events_admin_delete ON public.events;
CREATE POLICY events_admin_delete ON public.events FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS event_settings_select_policy ON public.event_settings;
CREATE POLICY event_settings_select_policy ON public.event_settings FOR SELECT USING (app_private.is_event_public(event_id) OR app_private.is_staff());
DROP POLICY IF EXISTS event_settings_admin_insert ON public.event_settings;
CREATE POLICY event_settings_admin_insert ON public.event_settings FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS event_settings_admin_update ON public.event_settings;
CREATE POLICY event_settings_admin_update ON public.event_settings FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS event_settings_admin_delete ON public.event_settings;
CREATE POLICY event_settings_admin_delete ON public.event_settings FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS registration_fields_select_policy ON public.registration_fields;
CREATE POLICY registration_fields_select_policy ON public.registration_fields FOR SELECT USING ((app_private.is_event_public(event_id) AND is_enabled = true) OR app_private.is_admin());
DROP POLICY IF EXISTS registration_fields_admin_insert ON public.registration_fields;
CREATE POLICY registration_fields_admin_insert ON public.registration_fields FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS registration_fields_admin_update ON public.registration_fields;
CREATE POLICY registration_fields_admin_update ON public.registration_fields FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS registration_fields_admin_delete ON public.registration_fields;
CREATE POLICY registration_fields_admin_delete ON public.registration_fields FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS announcements_select_policy ON public.announcements;
CREATE POLICY announcements_select_policy ON public.announcements FOR SELECT USING ((app_private.is_event_public(event_id) AND is_active = true AND (expires_at IS NULL OR expires_at > now())) OR app_private.is_admin());
DROP POLICY IF EXISTS announcements_admin_insert ON public.announcements;
CREATE POLICY announcements_admin_insert ON public.announcements FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS announcements_admin_update ON public.announcements;
CREATE POLICY announcements_admin_update ON public.announcements FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS announcements_admin_delete ON public.announcements;
CREATE POLICY announcements_admin_delete ON public.announcements FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS gallery_select_policy ON public.gallery;
CREATE POLICY gallery_select_policy ON public.gallery FOR SELECT USING ((app_private.is_event_public(event_id) AND is_published = true) OR app_private.is_admin());
DROP POLICY IF EXISTS gallery_admin_insert ON public.gallery;
CREATE POLICY gallery_admin_insert ON public.gallery FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS gallery_admin_update ON public.gallery;
CREATE POLICY gallery_admin_update ON public.gallery FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS gallery_admin_delete ON public.gallery;
CREATE POLICY gallery_admin_delete ON public.gallery FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS organizers_select_policy ON public.organizers;
CREATE POLICY organizers_select_policy ON public.organizers FOR SELECT USING ((app_private.is_event_public(event_id) AND is_published = true) OR app_private.is_admin());
DROP POLICY IF EXISTS organizers_admin_insert ON public.organizers;
CREATE POLICY organizers_admin_insert ON public.organizers FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS organizers_admin_update ON public.organizers;
CREATE POLICY organizers_admin_update ON public.organizers FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS organizers_admin_delete ON public.organizers;
CREATE POLICY organizers_admin_delete ON public.organizers FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS event_schedule_select_policy ON public.event_schedule;
CREATE POLICY event_schedule_select_policy ON public.event_schedule FOR SELECT USING ((app_private.is_event_public(event_id) AND is_published = true) OR app_private.is_admin());
DROP POLICY IF EXISTS event_schedule_admin_insert ON public.event_schedule;
CREATE POLICY event_schedule_admin_insert ON public.event_schedule FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS event_schedule_admin_update ON public.event_schedule;
CREATE POLICY event_schedule_admin_update ON public.event_schedule FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS event_schedule_admin_delete ON public.event_schedule;
CREATE POLICY event_schedule_admin_delete ON public.event_schedule FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS route_stops_select_policy ON public.route_stops;
CREATE POLICY route_stops_select_policy ON public.route_stops FOR SELECT USING ((app_private.is_event_public(event_id) AND is_published = true) OR app_private.is_admin());
DROP POLICY IF EXISTS route_stops_admin_insert ON public.route_stops;
CREATE POLICY route_stops_admin_insert ON public.route_stops FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS route_stops_admin_update ON public.route_stops;
CREATE POLICY route_stops_admin_update ON public.route_stops FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS route_stops_admin_delete ON public.route_stops;
CREATE POLICY route_stops_admin_delete ON public.route_stops FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS guidelines_select_policy ON public.guidelines;
CREATE POLICY guidelines_select_policy ON public.guidelines FOR SELECT USING ((app_private.is_event_public(event_id) AND is_published = true) OR app_private.is_admin());
DROP POLICY IF EXISTS guidelines_admin_insert ON public.guidelines;
CREATE POLICY guidelines_admin_insert ON public.guidelines FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS guidelines_admin_update ON public.guidelines;
CREATE POLICY guidelines_admin_update ON public.guidelines FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS guidelines_admin_delete ON public.guidelines;
CREATE POLICY guidelines_admin_delete ON public.guidelines FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS faqs_select_policy ON public.faqs;
CREATE POLICY faqs_select_policy ON public.faqs FOR SELECT USING ((app_private.is_event_public(event_id) AND is_published = true) OR app_private.is_admin());
DROP POLICY IF EXISTS faqs_admin_insert ON public.faqs;
CREATE POLICY faqs_admin_insert ON public.faqs FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS faqs_admin_update ON public.faqs;
CREATE POLICY faqs_admin_update ON public.faqs FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS faqs_admin_delete ON public.faqs;
CREATE POLICY faqs_admin_delete ON public.faqs FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS participants_admin_all ON public.participants;
CREATE POLICY participants_admin_all ON public.participants FOR ALL TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS participant_responses_admin_all ON public.participant_responses;
CREATE POLICY participant_responses_admin_all ON public.participant_responses FOR ALL TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS digital_passes_admin_all ON public.digital_passes;
CREATE POLICY digital_passes_admin_all ON public.digital_passes FOR ALL TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());

DROP POLICY IF EXISTS attendance_select_policy ON public.attendance;
CREATE POLICY attendance_select_policy ON public.attendance FOR SELECT TO authenticated USING (app_private.is_admin() OR (app_private.is_staff() AND checked_in_by = (select auth.uid())));
DROP POLICY IF EXISTS attendance_insert_policy ON public.attendance;
CREATE POLICY attendance_insert_policy ON public.attendance FOR INSERT TO authenticated WITH CHECK (app_private.is_admin() OR (app_private.is_staff() AND checked_in_by = (select auth.uid())));
DROP POLICY IF EXISTS attendance_admin_update_delete ON public.attendance;
CREATE POLICY attendance_admin_update_delete ON public.attendance FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS attendance_admin_delete ON public.attendance;
CREATE POLICY attendance_admin_delete ON public.attendance FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS distributions_select_policy ON public.distributions;
CREATE POLICY distributions_select_policy ON public.distributions FOR SELECT TO authenticated USING (app_private.is_admin() OR (app_private.is_staff() AND distributed_by = (select auth.uid())));
DROP POLICY IF EXISTS distributions_insert_policy ON public.distributions;
CREATE POLICY distributions_insert_policy ON public.distributions FOR INSERT TO authenticated WITH CHECK (app_private.is_admin() OR (app_private.is_staff() AND distributed_by = (select auth.uid())));
DROP POLICY IF EXISTS distributions_admin_update ON public.distributions;
CREATE POLICY distributions_admin_update ON public.distributions FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS distributions_admin_delete ON public.distributions;
CREATE POLICY distributions_admin_delete ON public.distributions FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS profiles_select_policy ON public.profiles;
CREATE POLICY profiles_select_policy ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()) OR app_private.is_admin());
DROP POLICY IF EXISTS profiles_admin_insert ON public.profiles;
CREATE POLICY profiles_admin_insert ON public.profiles FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS profiles_admin_update ON public.profiles;
CREATE POLICY profiles_admin_update ON public.profiles FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS profiles_admin_delete ON public.profiles;
CREATE POLICY profiles_admin_delete ON public.profiles FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS user_roles_select_policy ON public.user_roles;
CREATE POLICY user_roles_select_policy ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR app_private.is_admin());
DROP POLICY IF EXISTS user_roles_admin_insert ON public.user_roles;
CREATE POLICY user_roles_admin_insert ON public.user_roles FOR INSERT TO authenticated WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS user_roles_admin_update ON public.user_roles;
CREATE POLICY user_roles_admin_update ON public.user_roles FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS user_roles_admin_delete ON public.user_roles;
CREATE POLICY user_roles_admin_delete ON public.user_roles FOR DELETE TO authenticated USING (app_private.is_admin());

DROP POLICY IF EXISTS audit_logs_select_policy ON public.audit_logs;
CREATE POLICY audit_logs_select_policy ON public.audit_logs FOR SELECT TO authenticated USING (app_private.is_admin());
DROP POLICY IF EXISTS audit_logs_insert_policy ON public.audit_logs;
CREATE POLICY audit_logs_insert_policy ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (app_private.is_staff() AND (actor_id IS NULL OR actor_id = (select auth.uid())));

DROP POLICY IF EXISTS padayatra_media_admin_insert ON storage.objects;
CREATE POLICY padayatra_media_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'padayatra-media' AND app_private.is_admin());
DROP POLICY IF EXISTS padayatra_media_admin_update ON storage.objects;
CREATE POLICY padayatra_media_admin_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'padayatra-media' AND app_private.is_admin());
DROP POLICY IF EXISTS padayatra_media_admin_delete ON storage.objects;
CREATE POLICY padayatra_media_admin_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'padayatra-media' AND app_private.is_admin());

-- Switch clone_event_edition to SECURITY INVOKER (safe because caller is verified active admin with full RLS permissions!)
-- and move check_rate_limit out of exposed public schema or revoke from anon/authenticated explicitly.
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
  IF NOT app_private.is_admin() THEN
    RAISE EXCEPTION 'Only active administrators can create or clone annual editions.';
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
    v_new_event_id, (select auth.uid()), 'admin', 'edition_cloned', 'events', v_new_event_id::text,
    jsonb_build_object('source_event_id', p_source_event_id, 'edition_year', p_edition_year)
  );

  RETURN v_new_event_id;
END;
$$;

REVOKE ALL ON FUNCTION public.clone_event_edition(uuid, text, integer, text, text, text, text, text, boolean, boolean, boolean, boolean, boolean, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.clone_event_edition(uuid, text, integer, text, text, text, text, text, boolean, boolean, boolean, boolean, boolean, boolean, boolean) TO authenticated;

REVOKE ALL ON FUNCTION public.check_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, integer, integer) TO service_role;

-- Drop public helper wrappers now that RLS uses app_private.*
DROP FUNCTION IF EXISTS public.is_admin();
DROP FUNCTION IF EXISTS public.is_staff();
DROP FUNCTION IF EXISTS public.is_event_public(uuid);
DROP FUNCTION IF EXISTS public.current_user_role();

-- Covering indexes for composite (participant_id, event_id) foreign keys
CREATE INDEX IF NOT EXISTS idx_responses_participant_event ON public.participant_responses (participant_id, event_id);
CREATE INDEX IF NOT EXISTS idx_digital_passes_participant_event ON public.digital_passes (participant_id, event_id);
CREATE INDEX IF NOT EXISTS idx_attendance_participant_event ON public.attendance (participant_id, event_id);
CREATE INDEX IF NOT EXISTS idx_distributions_participant_event ON public.distributions (participant_id, event_id);
