-- ============================================================================
-- 002_rls_and_storage.sql
-- Strict Row Level Security policies and Storage bucket configuration
-- ============================================================================

-- Helper role & authorization functions (SECURITY DEFINER to avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.current_user_role()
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

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() = 'admin';
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role() IN ('admin', 'volunteer');
$$;

CREATE OR REPLACE FUNCTION public.is_event_public(eid uuid)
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

-- Enable RLS on all tables
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registration_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participant_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digital_passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_stops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guidelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Public Read & Admin Write Policies for Configuration / Editorial Tables
-- (Separate SELECT from INSERT/UPDATE/DELETE to avoid overlapping permissive policies)
-- ============================================================================

-- 1. events
DROP POLICY IF EXISTS events_select_policy ON public.events;
CREATE POLICY events_select_policy ON public.events
  FOR SELECT
  USING (is_published = true OR public.is_staff());

DROP POLICY IF EXISTS events_admin_insert ON public.events;
CREATE POLICY events_admin_insert ON public.events
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS events_admin_update ON public.events;
CREATE POLICY events_admin_update ON public.events
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS events_admin_delete ON public.events;
CREATE POLICY events_admin_delete ON public.events
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 2. event_settings
DROP POLICY IF EXISTS event_settings_select_policy ON public.event_settings;
CREATE POLICY event_settings_select_policy ON public.event_settings
  FOR SELECT
  USING (public.is_event_public(event_id) OR public.is_staff());

DROP POLICY IF EXISTS event_settings_admin_insert ON public.event_settings;
CREATE POLICY event_settings_admin_insert ON public.event_settings
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS event_settings_admin_update ON public.event_settings;
CREATE POLICY event_settings_admin_update ON public.event_settings
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS event_settings_admin_delete ON public.event_settings;
CREATE POLICY event_settings_admin_delete ON public.event_settings
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 3. registration_fields
DROP POLICY IF EXISTS registration_fields_select_policy ON public.registration_fields;
CREATE POLICY registration_fields_select_policy ON public.registration_fields
  FOR SELECT
  USING ((public.is_event_public(event_id) AND is_enabled = true) OR public.is_admin());

DROP POLICY IF EXISTS registration_fields_admin_insert ON public.registration_fields;
CREATE POLICY registration_fields_admin_insert ON public.registration_fields
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS registration_fields_admin_update ON public.registration_fields;
CREATE POLICY registration_fields_admin_update ON public.registration_fields
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS registration_fields_admin_delete ON public.registration_fields;
CREATE POLICY registration_fields_admin_delete ON public.registration_fields
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 4. announcements
DROP POLICY IF EXISTS announcements_select_policy ON public.announcements;
CREATE POLICY announcements_select_policy ON public.announcements
  FOR SELECT
  USING (
    (public.is_event_public(event_id) AND is_active = true AND (expires_at IS NULL OR expires_at > now()))
    OR public.is_admin()
  );

DROP POLICY IF EXISTS announcements_admin_insert ON public.announcements;
CREATE POLICY announcements_admin_insert ON public.announcements
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS announcements_admin_update ON public.announcements;
CREATE POLICY announcements_admin_update ON public.announcements
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS announcements_admin_delete ON public.announcements;
CREATE POLICY announcements_admin_delete ON public.announcements
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 5. gallery
DROP POLICY IF EXISTS gallery_select_policy ON public.gallery;
CREATE POLICY gallery_select_policy ON public.gallery
  FOR SELECT
  USING ((public.is_event_public(event_id) AND is_published = true) OR public.is_admin());

DROP POLICY IF EXISTS gallery_admin_insert ON public.gallery;
CREATE POLICY gallery_admin_insert ON public.gallery
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS gallery_admin_update ON public.gallery;
CREATE POLICY gallery_admin_update ON public.gallery
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS gallery_admin_delete ON public.gallery;
CREATE POLICY gallery_admin_delete ON public.gallery
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 6. organizers
DROP POLICY IF EXISTS organizers_select_policy ON public.organizers;
CREATE POLICY organizers_select_policy ON public.organizers
  FOR SELECT
  USING ((public.is_event_public(event_id) AND is_published = true) OR public.is_admin());

DROP POLICY IF EXISTS organizers_admin_insert ON public.organizers;
CREATE POLICY organizers_admin_insert ON public.organizers
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS organizers_admin_update ON public.organizers;
CREATE POLICY organizers_admin_update ON public.organizers
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS organizers_admin_delete ON public.organizers;
CREATE POLICY organizers_admin_delete ON public.organizers
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 7. event_schedule
DROP POLICY IF EXISTS event_schedule_select_policy ON public.event_schedule;
CREATE POLICY event_schedule_select_policy ON public.event_schedule
  FOR SELECT
  USING ((public.is_event_public(event_id) AND is_published = true) OR public.is_admin());

DROP POLICY IF EXISTS event_schedule_admin_insert ON public.event_schedule;
CREATE POLICY event_schedule_admin_insert ON public.event_schedule
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS event_schedule_admin_update ON public.event_schedule;
CREATE POLICY event_schedule_admin_update ON public.event_schedule
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS event_schedule_admin_delete ON public.event_schedule;
CREATE POLICY event_schedule_admin_delete ON public.event_schedule
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 8. route_stops
DROP POLICY IF EXISTS route_stops_select_policy ON public.route_stops;
CREATE POLICY route_stops_select_policy ON public.route_stops
  FOR SELECT
  USING ((public.is_event_public(event_id) AND is_published = true) OR public.is_admin());

DROP POLICY IF EXISTS route_stops_admin_insert ON public.route_stops;
CREATE POLICY route_stops_admin_insert ON public.route_stops
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS route_stops_admin_update ON public.route_stops;
CREATE POLICY route_stops_admin_update ON public.route_stops
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS route_stops_admin_delete ON public.route_stops;
CREATE POLICY route_stops_admin_delete ON public.route_stops
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 9. guidelines
DROP POLICY IF EXISTS guidelines_select_policy ON public.guidelines;
CREATE POLICY guidelines_select_policy ON public.guidelines
  FOR SELECT
  USING ((public.is_event_public(event_id) AND is_published = true) OR public.is_admin());

DROP POLICY IF EXISTS guidelines_admin_insert ON public.guidelines;
CREATE POLICY guidelines_admin_insert ON public.guidelines
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS guidelines_admin_update ON public.guidelines;
CREATE POLICY guidelines_admin_update ON public.guidelines
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS guidelines_admin_delete ON public.guidelines;
CREATE POLICY guidelines_admin_delete ON public.guidelines
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 10. faqs
DROP POLICY IF EXISTS faqs_select_policy ON public.faqs;
CREATE POLICY faqs_select_policy ON public.faqs
  FOR SELECT
  USING ((public.is_event_public(event_id) AND is_published = true) OR public.is_admin());

DROP POLICY IF EXISTS faqs_admin_insert ON public.faqs;
CREATE POLICY faqs_admin_insert ON public.faqs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS faqs_admin_update ON public.faqs;
CREATE POLICY faqs_admin_update ON public.faqs
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS faqs_admin_delete ON public.faqs;
CREATE POLICY faqs_admin_delete ON public.faqs
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- Restricted PII & Operational Tables
-- ============================================================================

-- 11. participants (No public read/insert, no volunteer bulk select)
DROP POLICY IF EXISTS participants_admin_all ON public.participants;
CREATE POLICY participants_admin_all ON public.participants
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 12. participant_responses (Admin only; registration goes through Edge Function)
DROP POLICY IF EXISTS participant_responses_admin_all ON public.participant_responses;
CREATE POLICY participant_responses_admin_all ON public.participant_responses
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 13. digital_passes (Admin read/update; volunteer scans via volunteer-scan Edge Function)
DROP POLICY IF EXISTS digital_passes_admin_all ON public.digital_passes;
CREATE POLICY digital_passes_admin_all ON public.digital_passes
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 14. attendance (Admins see all; volunteers see only their own recorded check-ins)
DROP POLICY IF EXISTS attendance_select_policy ON public.attendance;
CREATE POLICY attendance_select_policy ON public.attendance
  FOR SELECT TO authenticated
  USING (public.is_admin() OR (public.is_staff() AND checked_in_by = (select auth.uid())));

DROP POLICY IF EXISTS attendance_insert_policy ON public.attendance;
CREATE POLICY attendance_insert_policy ON public.attendance
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR (public.is_staff() AND checked_in_by = (select auth.uid())));

DROP POLICY IF EXISTS attendance_admin_update_delete ON public.attendance;
CREATE POLICY attendance_admin_update_delete ON public.attendance
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS attendance_admin_delete ON public.attendance;
CREATE POLICY attendance_admin_delete ON public.attendance
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 15. distributions (Admins see all; volunteers see only their own distributions)
DROP POLICY IF EXISTS distributions_select_policy ON public.distributions;
CREATE POLICY distributions_select_policy ON public.distributions
  FOR SELECT TO authenticated
  USING (public.is_admin() OR (public.is_staff() AND distributed_by = (select auth.uid())));

DROP POLICY IF EXISTS distributions_insert_policy ON public.distributions;
CREATE POLICY distributions_insert_policy ON public.distributions
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR (public.is_staff() AND distributed_by = (select auth.uid())));

DROP POLICY IF EXISTS distributions_admin_update ON public.distributions;
CREATE POLICY distributions_admin_update ON public.distributions
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS distributions_admin_delete ON public.distributions;
CREATE POLICY distributions_admin_delete ON public.distributions
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 16. profiles
DROP POLICY IF EXISTS profiles_select_policy ON public.profiles;
CREATE POLICY profiles_select_policy ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS profiles_admin_insert ON public.profiles;
CREATE POLICY profiles_admin_insert ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS profiles_admin_update ON public.profiles;
CREATE POLICY profiles_admin_update ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS profiles_admin_delete ON public.profiles;
CREATE POLICY profiles_admin_delete ON public.profiles
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 17. user_roles
DROP POLICY IF EXISTS user_roles_select_policy ON public.user_roles;
CREATE POLICY user_roles_select_policy ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS user_roles_admin_insert ON public.user_roles;
CREATE POLICY user_roles_admin_insert ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS user_roles_admin_update ON public.user_roles;
CREATE POLICY user_roles_admin_update ON public.user_roles
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS user_roles_admin_delete ON public.user_roles;
CREATE POLICY user_roles_admin_delete ON public.user_roles
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- 18. audit_logs (Append-only for staff; readable only by admins)
DROP POLICY IF EXISTS audit_logs_select_policy ON public.audit_logs;
CREATE POLICY audit_logs_select_policy ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS audit_logs_insert_policy ON public.audit_logs;
CREATE POLICY audit_logs_insert_policy ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_staff() AND (actor_id IS NULL OR actor_id = (select auth.uid())));

-- 19. rate_limits (Deny all client access explicitly; only service_role Edge Functions bypass RLS)
DROP POLICY IF EXISTS rate_limits_deny_all ON public.rate_limits;
CREATE POLICY rate_limits_deny_all ON public.rate_limits
  FOR ALL
  USING (false)
  WITH CHECK (false);

-- ============================================================================
-- Supabase Storage Bucket & Policies
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'padayatra-media',
  'padayatra-media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS padayatra_media_public_read ON storage.objects;
CREATE POLICY padayatra_media_public_read ON storage.objects
  FOR SELECT
  USING (bucket_id = 'padayatra-media');

DROP POLICY IF EXISTS padayatra_media_admin_insert ON storage.objects;
CREATE POLICY padayatra_media_admin_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'padayatra-media' AND public.is_admin());

DROP POLICY IF EXISTS padayatra_media_admin_update ON storage.objects;
CREATE POLICY padayatra_media_admin_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'padayatra-media' AND public.is_admin());

DROP POLICY IF EXISTS padayatra_media_admin_delete ON storage.objects;
CREATE POLICY padayatra_media_admin_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'padayatra-media' AND public.is_admin());
