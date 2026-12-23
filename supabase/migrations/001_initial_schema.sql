-- ============================================================================
-- 001_initial_schema.sql
-- Normalized PostgreSQL schema for Shri Siddhivinayak Navsachi Padayatra
-- Annual Devotional Event Registration & Management Platform
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. Annual Event Editions
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  edition_year integer NOT NULL CHECK (edition_year >= 2024 AND edition_year <= 2100),
  edition_label_mr text NOT NULL,
  edition_label_en text NOT NULL,
  title_mr text NOT NULL,
  title_en text NOT NULL,
  tagline_mr text NOT NULL DEFAULT '',
  tagline_en text NOT NULL DEFAULT '',
  event_date timestamptz NULL,
  date_confirmed boolean NOT NULL DEFAULT false,
  registration_status text NOT NULL DEFAULT 'coming_soon'
    CHECK (registration_status IN ('coming_soon', 'open', 'closed')),
  is_published boolean NOT NULL DEFAULT false,
  is_current boolean NOT NULL DEFAULT false,
  is_archived boolean NOT NULL DEFAULT false,
  pass_code_prefix text NOT NULL,
  created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_event_confirmed_date CHECK (
    (date_confirmed = false) OR (date_confirmed = true AND event_date IS NOT NULL)
  ),
  CONSTRAINT chk_archived_not_current CHECK (
    NOT (is_archived = true AND is_current = true)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_events_single_current
  ON public.events (is_current)
  WHERE is_current = true;

CREATE INDEX IF NOT EXISTS idx_events_published_current
  ON public.events (is_published, is_current, edition_year DESC);

-- 2. Event Settings (1:1 per edition)
CREATE TABLE IF NOT EXISTS public.event_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL UNIQUE REFERENCES public.events(id) ON DELETE CASCADE,
  about_lead_mr text NOT NULL DEFAULT '',
  about_lead_en text NOT NULL DEFAULT '',
  about_body_mr text NOT NULL DEFAULT '',
  about_body_en text NOT NULL DEFAULT '',
  organizer_name_mr text NOT NULL DEFAULT '',
  organizer_name_en text NOT NULL DEFAULT '',
  organizer_desc_mr text NOT NULL DEFAULT '',
  organizer_desc_en text NOT NULL DEFAULT '',
  route_is_reference boolean NOT NULL DEFAULT true,
  route_confirmed boolean NOT NULL DEFAULT false,
  route_note_mr text NOT NULL DEFAULT '',
  route_note_en text NOT NULL DEFAULT '',
  schedule_confirmed boolean NOT NULL DEFAULT false,
  committee_confirmed boolean NOT NULL DEFAULT false,
  contact_location_mr text NOT NULL DEFAULT '',
  contact_location_en text NOT NULL DEFAULT '',
  contact_address_mr text NULL,
  contact_address_en text NULL,
  contact_phone text NULL,
  contact_email text NULL,
  whatsapp_url text NULL,
  registration_capacity integer NULL CHECK (registration_capacity IS NULL OR registration_capacity > 0),
  registration_notice_mr text NULL,
  registration_notice_en text NULL,
  privacy_notice_mr text NULL,
  privacy_notice_en text NULL,
  badge_enabled boolean NOT NULL DEFAULT true,
  coupon_enabled boolean NOT NULL DEFAULT true,
  pass_footer_note_mr text NULL,
  pass_footer_note_en text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Configurable Registration Fields (per edition)
CREATE TABLE IF NOT EXISTS public.registration_fields (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  field_key text NOT NULL,
  field_type text NOT NULL CHECK (field_type IN ('text', 'tel', 'email', 'number', 'select', 'textarea', 'checkbox')),
  label_mr text NOT NULL,
  label_en text NOT NULL,
  placeholder_mr text NULL,
  placeholder_en text NULL,
  help_text_mr text NULL,
  help_text_en text NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_required boolean NOT NULL DEFAULT false,
  is_enabled boolean NOT NULL DEFAULT true,
  is_system boolean NOT NULL DEFAULT false,
  validation_rules jsonb NOT NULL DEFAULT '{}'::jsonb,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_registration_fields_event_key UNIQUE (event_id, field_key),
  CONSTRAINT chk_no_sensitive_field_key CHECK (
    lower(field_key) !~ '(aadhaar|aadhar|uidai|pan_card|pancard|passport|ssn|bank_account|credit_card|debit_card)'
  ),
  CONSTRAINT chk_no_sensitive_field_label CHECK (
    lower(label_en) !~ '(aadhaar|aadhar|uidai)' AND label_mr !~ '(आधार क्रमांक|आधार कार्ड)'
  )
);

CREATE INDEX IF NOT EXISTS idx_registration_fields_event_order
  ON public.registration_fields (event_id, is_enabled, display_order);

-- 4. Participants (strictly isolated per edition)
CREATE TABLE IF NOT EXISTS public.participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  registration_code text NOT NULL UNIQUE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2 AND char_length(full_name) <= 150),
  mobile_number text NOT NULL CHECK (mobile_number ~ '^[6-9][0-9]{9}$'),
  email text NULL CHECK (email IS NULL OR email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  locality text NULL,
  age_group text NULL,
  gender text NULL,
  emergency_contact text NULL CHECK (emergency_contact IS NULL OR emergency_contact ~ '^[6-9][0-9]{9}$'),
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  consent_accepted boolean NOT NULL DEFAULT false CHECK (consent_accepted = true),
  consent_accepted_at timestamptz NOT NULL DEFAULT now(),
  recovery_pin_hash text NOT NULL,
  recovery_pin_salt text NOT NULL,
  language_preference text NOT NULL DEFAULT 'mr' CHECK (language_preference IN ('mr', 'en')),
  registered_ip_hash text NULL,
  admin_notes text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_participants_id_event UNIQUE (id, event_id)
);

-- Prevent duplicate active registrations per mobile number within the same annual edition
CREATE UNIQUE INDEX IF NOT EXISTS uq_participants_event_mobile_active
  ON public.participants (event_id, mobile_number)
  WHERE status <> 'cancelled';

CREATE INDEX IF NOT EXISTS idx_participants_event_status_created
  ON public.participants (event_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_participants_event_name
  ON public.participants (event_id, full_name);

-- 5. Participant Dynamic Field Responses
CREATE TABLE IF NOT EXISTS public.participant_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  participant_id uuid NOT NULL,
  field_id uuid NULL REFERENCES public.registration_fields(id) ON DELETE SET NULL,
  field_key text NOT NULL,
  response_value text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_participant_responses_key UNIQUE (participant_id, field_key),
  CONSTRAINT fk_responses_participant_event FOREIGN KEY (participant_id, event_id)
    REFERENCES public.participants(id, event_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_responses_event_participant
  ON public.participant_responses (event_id, participant_id);

-- 6. Digital QR Passes (stores only cryptographic hash of token, never PII inside QR)
CREATE TABLE IF NOT EXISTS public.digital_passes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  participant_id uuid NOT NULL UNIQUE,
  registration_code text NOT NULL UNIQUE,
  token_hash text NOT NULL UNIQUE,
  pass_status text NOT NULL DEFAULT 'active' CHECK (pass_status IN ('active', 'revoked')),
  reissued_count integer NOT NULL DEFAULT 0,
  last_issued_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_passes_participant_event FOREIGN KEY (participant_id, event_id)
    REFERENCES public.participants(id, event_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_digital_passes_event_status
  ON public.digital_passes (event_id, pass_status);

-- 7. Attendance (unique check-in per participant per edition)
CREATE TABLE IF NOT EXISTS public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  participant_id uuid NOT NULL UNIQUE,
  checked_in_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  checked_in_at timestamptz NOT NULL DEFAULT now(),
  checkpoint_name text NOT NULL DEFAULT 'start_gate',
  notes text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_attendance_participant_event FOREIGN KEY (participant_id, event_id)
    REFERENCES public.participants(id, event_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_attendance_event_time
  ON public.attendance (event_id, checked_in_at DESC);

-- 8. Badge & Coupon Distributions (unique per participant and item_type)
CREATE TABLE IF NOT EXISTS public.distributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  participant_id uuid NOT NULL,
  item_type text NOT NULL CHECK (item_type IN ('badge', 'coupon')),
  distributed_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  distributed_at timestamptz NOT NULL DEFAULT now(),
  notes text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_distributions_participant_item UNIQUE (participant_id, item_type),
  CONSTRAINT fk_distributions_participant_event FOREIGN KEY (participant_id, event_id)
    REFERENCES public.participants(id, event_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_distributions_event_item_time
  ON public.distributions (event_id, item_type, distributed_at DESC);

-- 9. Announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title_mr text NOT NULL,
  title_en text NOT NULL,
  message_mr text NOT NULL,
  message_en text NOT NULL,
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'important', 'urgent')),
  is_active boolean NOT NULL DEFAULT true,
  published_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NULL,
  created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_announcements_event_active
  ON public.announcements (event_id, is_active, published_at DESC);

-- 10. Gallery
CREATE TABLE IF NOT EXISTS public.gallery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  storage_path text NULL,
  image_url text NOT NULL,
  alt_mr text NOT NULL,
  alt_en text NOT NULL,
  caption_mr text NULL,
  caption_en text NULL,
  edition_year_label text NULL,
  is_published boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gallery_event_order
  ON public.gallery (event_id, is_published, display_order);

-- 11. Organizers / Committee Members
CREATE TABLE IF NOT EXISTS public.organizers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name_mr text NOT NULL,
  name_en text NOT NULL,
  designation_mr text NOT NULL,
  designation_en text NOT NULL,
  photo_url text NULL,
  photo_storage_path text NULL,
  contact_phone text NULL,
  is_published boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_organizers_event_order
  ON public.organizers (event_id, is_published, display_order);

-- 12. Programme Schedule
CREATE TABLE IF NOT EXISTS public.event_schedule (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  time_label_mr text NOT NULL,
  time_label_en text NOT NULL,
  title_mr text NOT NULL,
  title_en text NOT NULL,
  description_mr text NULL,
  description_en text NULL,
  location_mr text NULL,
  location_en text NULL,
  is_published boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_schedule_event_order
  ON public.event_schedule (event_id, is_published, display_order);

-- 13. Route Stops
CREATE TABLE IF NOT EXISTS public.route_stops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  stop_role text NOT NULL CHECK (stop_role IN ('start', 'intermediate', 'destination')),
  title_mr text NOT NULL,
  title_en text NOT NULL,
  locality_mr text NOT NULL,
  locality_en text NOT NULL,
  landmark_mr text NULL,
  landmark_en text NULL,
  estimated_time_mr text NULL,
  estimated_time_en text NULL,
  is_reference_only boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_route_stops_event_order
  ON public.route_stops (event_id, is_published, display_order);

-- 14. Guidelines
CREATE TABLE IF NOT EXISTS public.guidelines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  category text NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'health', 'discipline', 'safety')),
  title_mr text NOT NULL,
  title_en text NOT NULL,
  body_mr text NOT NULL,
  body_en text NOT NULL,
  is_published boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_guidelines_event_order
  ON public.guidelines (event_id, is_published, display_order);

-- 15. FAQs
CREATE TABLE IF NOT EXISTS public.faqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  question_mr text NOT NULL,
  question_en text NOT NULL,
  answer_mr text NOT NULL,
  answer_en text NOT NULL,
  is_published boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_faqs_event_order
  ON public.faqs (event_id, is_published, display_order);

-- 16. Staff Profiles (Admins & Volunteers only; devotees do not create accounts)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text NULL,
  assigned_checkpoint text NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 17. User Roles
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'volunteer')),
  created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 18. Immutable Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NULL REFERENCES public.events(id) ON DELETE SET NULL,
  actor_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role text NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_event_created
  ON public.audit_logs (event_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_created
  ON public.audit_logs (actor_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_events_created_by ON public.events (created_by);
CREATE INDEX IF NOT EXISTS idx_responses_field_id ON public.participant_responses (field_id);
CREATE INDEX IF NOT EXISTS idx_attendance_checked_in_by ON public.attendance (checked_in_by);
CREATE INDEX IF NOT EXISTS idx_distributions_distributed_by ON public.distributions (distributed_by);
CREATE INDEX IF NOT EXISTS idx_announcements_created_by ON public.announcements (created_by);
CREATE INDEX IF NOT EXISTS idx_user_roles_created_by ON public.user_roles (created_by);

-- Internal Server Rate Limiting Table (Edge Functions only via service_role)
CREATE TABLE IF NOT EXISTS public.rate_limits (
  bucket_key text PRIMARY KEY,
  hit_count integer NOT NULL DEFAULT 1,
  window_start timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Attach updated_at triggers to all mutable tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'events', 'event_settings', 'registration_fields', 'participants',
    'participant_responses', 'digital_passes', 'attendance', 'distributions',
    'announcements', 'gallery', 'organizers', 'event_schedule',
    'route_stops', 'guidelines', 'faqs', 'profiles', 'user_roles', 'rate_limits'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;
