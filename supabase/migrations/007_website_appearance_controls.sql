-- ============================================================================
-- 007_website_appearance_controls.sql
-- Adds configurable Hero Focal Point, dedicated Pooja/Devotees photography
-- slots, and per-section visibility toggles in event_settings so Admins can
-- curate Website Appearance dynamically without source-code edits.
-- ============================================================================

ALTER TABLE public.event_settings
  ADD COLUMN IF NOT EXISTS hero_focal_point text NOT NULL DEFAULT 'center',
  ADD COLUMN IF NOT EXISTS pooja_image_url text NULL,
  ADD COLUMN IF NOT EXISTS devotees_image_url text NULL,
  ADD COLUMN IF NOT EXISTS section_visibility jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.event_settings DROP CONSTRAINT IF EXISTS chk_event_settings_hero_focal;
ALTER TABLE public.event_settings
  ADD CONSTRAINT chk_event_settings_hero_focal CHECK (
    hero_focal_point IN ('center', 'top', 'bottom', 'left', 'right', 'center 25%', 'center 35%', 'center 70%')
  );

-- Update clone_event_edition to carry non-sensitive Website Appearance settings forward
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
    slug, edition_year, edition_number, edition_label_mr, edition_label_en,
    title_mr, title_en, tagline_mr, tagline_en, promo_tagline_mr, promo_tagline_en,
    timezone, event_date, date_confirmed, registration_status,
    is_published, is_current, is_archived, pass_code_prefix, created_by
  )
  VALUES (
    p_slug, p_edition_year, v_src.edition_number + 1, p_edition_label_mr, p_edition_label_en,
    p_title_mr, p_title_en, v_src.tagline_mr, v_src.tagline_en, v_src.promo_tagline_mr, v_src.promo_tagline_en,
    v_src.timezone, NULL, false, 'coming_soon', false, false, false, p_pass_code_prefix, (select auth.uid())
  )
  RETURNING id INTO v_new_event_id;

  IF p_copy_settings THEN
    INSERT INTO public.event_settings (
      event_id, about_lead_mr, about_lead_en, about_body_mr, about_body_en,
      organizer_name_mr, organizer_name_en, organizer_desc_mr, organizer_desc_en,
      founder_name_mr, founder_name_en, founder_role_mr, founder_role_en,
      founder_photo_url, founder_photo_storage_path, founder_published,
      route_is_reference, route_confirmed, route_note_mr, route_note_en,
      schedule_confirmed, committee_confirmed,
      contact_location_mr, contact_location_en, contact_address_mr, contact_address_en,
      contact_phone, contact_email, whatsapp_url,
      secondary_contact_phone, secondary_contact_published, whatsapp_confirmed,
      poster_published,
      hero_image_url, hero_focal_point, about_image_url,
      start_temple_image_url, destination_temple_image_url,
      pooja_image_url, devotees_image_url,
      foundation_logo_url, social_share_image_url, section_visibility,
      registration_capacity, registration_notice_mr, registration_notice_en,
      privacy_notice_mr, privacy_notice_en, badge_enabled, coupon_enabled,
      pass_footer_note_mr, pass_footer_note_en
    )
    SELECT
      v_new_event_id, about_lead_mr, about_lead_en, about_body_mr, about_body_en,
      organizer_name_mr, organizer_name_en, organizer_desc_mr, organizer_desc_en,
      founder_name_mr, founder_name_en, founder_role_mr, founder_role_en,
      founder_photo_url, founder_photo_storage_path, founder_published,
      true, false, route_note_mr, route_note_en, false, false,
      contact_location_mr, contact_location_en, contact_address_mr, contact_address_en,
      contact_phone, contact_email, whatsapp_url,
      secondary_contact_phone, false, false,
      false,
      hero_image_url, hero_focal_point, about_image_url,
      start_temple_image_url, destination_temple_image_url,
      pooja_image_url, devotees_image_url,
      foundation_logo_url, social_share_image_url, section_visibility,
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
