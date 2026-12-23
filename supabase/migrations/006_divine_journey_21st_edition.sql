-- ============================================================================
-- 006_divine_journey_21st_edition.sql
-- Transform platform data model for the 21st Edition ("The Divine Journey"),
-- Google Form 2026 schema, minor guardian consent, poster & photography assets,
-- founder identity, primary/secondary contact governance, and provisional seed.
-- ============================================================================

-- 1. Extend events table for edition number, timezone, and promotional tagline
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS edition_number integer NOT NULL DEFAULT 21 CHECK (edition_number >= 1 AND edition_number <= 500),
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  ADD COLUMN IF NOT EXISTS promo_tagline_mr text NOT NULL DEFAULT 'नवी मुंबईचा सर्वात मोठा पदयात्रा उत्सव',
  ADD COLUMN IF NOT EXISTS promo_tagline_en text NOT NULL DEFAULT 'NAVI MUMBAI''S BIGGEST PADYATRA UTSAV';

-- 2. Extend event_settings for Founder, Contact governance, Poster, and centralized Assets
ALTER TABLE public.event_settings
  ADD COLUMN IF NOT EXISTS founder_name_mr text NOT NULL DEFAULT 'श्री. आनंद कामत',
  ADD COLUMN IF NOT EXISTS founder_name_en text NOT NULL DEFAULT 'Shri Anand Kamat',
  ADD COLUMN IF NOT EXISTS founder_role_mr text NOT NULL DEFAULT 'संस्थापक / अध्यक्ष',
  ADD COLUMN IF NOT EXISTS founder_role_en text NOT NULL DEFAULT 'Founder / President',
  ADD COLUMN IF NOT EXISTS founder_photo_url text NULL,
  ADD COLUMN IF NOT EXISTS founder_photo_storage_path text NULL,
  ADD COLUMN IF NOT EXISTS founder_published boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS secondary_contact_phone text NULL,
  ADD COLUMN IF NOT EXISTS secondary_contact_published boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS whatsapp_confirmed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS poster_image_url text NULL,
  ADD COLUMN IF NOT EXISTS poster_storage_path text NULL,
  ADD COLUMN IF NOT EXISTS poster_published boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS hero_image_url text NULL,
  ADD COLUMN IF NOT EXISTS about_image_url text NULL,
  ADD COLUMN IF NOT EXISTS start_temple_image_url text NULL,
  ADD COLUMN IF NOT EXISTS destination_temple_image_url text NULL,
  ADD COLUMN IF NOT EXISTS foundation_logo_url text NULL,
  ADD COLUMN IF NOT EXISTS social_share_image_url text NULL;

-- 3. Extend participants for exact 2026 Google Form fields + minor guardian consent workflow
ALTER TABLE public.participants
  ADD COLUMN IF NOT EXISTS age integer NULL,
  ADD COLUMN IF NOT EXISTS address text NULL,
  ADD COLUMN IF NOT EXISTS is_minor boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS guardian_name text NULL,
  ADD COLUMN IF NOT EXISTS guardian_mobile text NULL,
  ADD COLUMN IF NOT EXISTS guardian_consent boolean NOT NULL DEFAULT false;

ALTER TABLE public.participants DROP CONSTRAINT IF EXISTS chk_participants_age;
ALTER TABLE public.participants
  ADD CONSTRAINT chk_participants_age CHECK (age IS NULL OR (age >= 1 AND age <= 120));

ALTER TABLE public.participants DROP CONSTRAINT IF EXISTS chk_participants_guardian_mobile;
ALTER TABLE public.participants
  ADD CONSTRAINT chk_participants_guardian_mobile CHECK (
    guardian_mobile IS NULL OR guardian_mobile ~ '^[6-9][0-9]{9}$'
  );

-- 4. Update clone_event_edition so cloned editions inherit non-sensitive branding & assets safely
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
      hero_image_url, about_image_url, start_temple_image_url, destination_temple_image_url,
      foundation_logo_url, social_share_image_url,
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
      hero_image_url, about_image_url, start_temple_image_url, destination_temple_image_url,
      foundation_logo_url, social_share_image_url,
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

-- 5. Seed provisional 21st Edition configuration onto padayatra-2027
--    Provisional poster info is editable in Admin and awaits admin confirmation before countdown/open registration.
DO $$
DECLARE
  v_event_id uuid;
  v_participant_count integer;
BEGIN
  SELECT id INTO v_event_id FROM public.events WHERE slug = 'padayatra-2027';
  IF v_event_id IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.events
  SET
    edition_number = 21,
    edition_label_mr = '२०२७',
    edition_label_en = '2027',
    title_mr = '॥ श्री सिद्धिविनायक नवसाची पदयात्रा ॥',
    title_en = 'Shri Siddhivinayak Navsachi Padayatra',
    tagline_mr = 'श्रद्धेची वाट, भक्तीचा प्रवास, बाप्पाच्या चरणी संकल्प.',
    tagline_en = 'Every Step a Prayer. Every Journey a Blessing.',
    promo_tagline_mr = 'नवी मुंबईचा सर्वात मोठा पदयात्रा उत्सव',
    promo_tagline_en = 'NAVI MUMBAI''S BIGGEST PADYATRA UTSAV',
    timezone = 'Asia/Kolkata',
    -- Supplied sample poster date (Saturday, 13 Nov 2027, 6:00 PM IST); remains date_confirmed=false until Admin approves!
    event_date = '2027-11-13T18:00:00+05:30',
    date_confirmed = false,
    registration_status = 'coming_soon'
  WHERE id = v_event_id;

  UPDATE public.event_settings
  SET
    organizer_name_mr = 'अपना फाउंडेशन, ऐरोली आयोजित (रजि.)',
    organizer_name_en = 'Apna Foundation, Airoli (Registered)',
    founder_name_mr = 'श्री. आनंद कामत',
    founder_name_en = 'Shri Anand Kamat',
    founder_role_mr = 'संस्थापक / अध्यक्ष',
    founder_role_en = 'Founder / President',
    founder_published = true,
    contact_phone = '+91 8433716465',
    secondary_contact_phone = '+91 8976571622',
    secondary_contact_published = false,
    whatsapp_confirmed = false,
    poster_published = false,
    schedule_confirmed = false,
    route_is_reference = true,
    route_confirmed = false,
    committee_confirmed = false
  WHERE event_id = v_event_id;

  -- Seed the 3 programme highlights without assigning individual clock timings (awaits Admin approval via schedule_confirmed)
  IF NOT EXISTS (SELECT 1 FROM public.event_schedule WHERE event_id = v_event_id) THEN
    INSERT INTO public.event_schedule (
      event_id, time_label_mr, time_label_en, title_mr, title_en,
      description_mr, description_en, location_mr, location_en, is_published, display_order
    )
    VALUES
      (
        v_event_id, 'चरण १', 'Programme I',
        'श्री गणेश पूजन', 'Ganesh Pooja',
        'संध्याकाळी ६:०० वा. पासून प्रारंभिक विधीवत पूजन व प्रार्थना.', 'Sacred Ganesh Pooja ceremonies from 6:00 PM IST onwards.',
        'श्री सिद्धिविनायक मंदिर, सेक्टर ५, ऐरोली', 'Shri Siddhivinayak Mandir, Sector 5, Airoli',
        true, 1
      ),
      (
        v_event_id, 'चरण २', 'Programme II',
        'प्रसाद', 'Prasad',
        'सर्व भाविकांसाठी पवित्र प्रसाद वितरण.', 'Sacred Prasad distribution for assembled devotees.',
        'श्री सिद्धिविनायक मंदिर, सेक्टर ५, ऐरोली', 'Shri Siddhivinayak Mandir, Sector 5, Airoli',
        true, 2
      ),
      (
        v_event_id, 'चरण ३', 'Programme III',
        'पदयात्रा आरंभ', 'Padayatra Arambh',
        'श्री सिद्धिविनायक मंदिर, प्रभादेवी, दादरकडे पवित्र पायी प्रस्थान.', 'Sacred barefoot devotional walk towards Shri Siddhivinayak Mandir, Prabhadevi, Dadar.',
        'ऐरोली ते प्रभादेवी, दादर', 'Airoli to Prabhadevi, Dadar',
        true, 3
      );
  END IF;

  -- Safely replace registration schema with 2026 Google Form fields when no participant responses exist yet
  SELECT count(*) INTO v_participant_count FROM public.participants WHERE event_id = v_event_id;
  IF v_participant_count = 0 THEN
    DELETE FROM public.registration_fields WHERE event_id = v_event_id;

    INSERT INTO public.registration_fields (
      event_id, field_key, field_type, label_mr, label_en,
      placeholder_mr, placeholder_en, help_text_mr, help_text_en,
      options, is_required, is_enabled, is_system, validation_rules, display_order
    )
    VALUES
      (
        v_event_id, 'full_name', 'text', 'पूर्ण नाव', 'Full Name',
        'उदा. सोहम राजेश मगर', 'e.g. Soham Rajesh Magar',
        'डिजिटल पासवर हेच नाव दिसेल.', 'This name will appear on your official digital pass.',
        '[]'::jsonb, true, true, true, '{"minLength": 2, "maxLength": 120}'::jsonb, 1
      ),
      (
        v_event_id, 'gender', 'select', 'लिंग', 'Gender',
        'लिंग निवडा', 'Select gender',
        NULL, NULL,
        '[{"value": "male", "label_mr": "पुरुष", "label_en": "Male"}, {"value": "female", "label_mr": "स्त्री", "label_en": "Female"}]'::jsonb,
        true, true, false, '{}'::jsonb, 2
      ),
      (
        v_event_id, 'age', 'number', 'वय', 'Age',
        'उदा. २५', 'e.g. 25',
        '१८ वर्षांखालील सहभागींसाठी पालकांची संमती आवश्यक राहील.', 'Guardian consent is required for participants under 18 years.',
        '[]'::jsonb, true, true, false, '{"min": 1, "max": 120}'::jsonb, 3
      ),
      (
        v_event_id, 'mobile_number', 'tel', 'मोबाईल क्रमांक', 'Mobile Number',
        '१० अंकी मोबाईल क्रमांक', '10-digit mobile number',
        'प्रत्येक भक्तासाठी स्वतंत्र मोबाईल क्रमांक आवश्यक.', 'A unique 10-digit mobile number is required per devotee.',
        '[]'::jsonb, true, true, true, '{"pattern": "^[6-9][0-9]{9}$"}'::jsonb, 4
      ),
      (
        v_event_id, 'address', 'textarea', 'पत्ता', 'Address',
        'संपूर्ण पत्ता (घर क्रमांक, सेक्टर/विभाग, शहर)', 'Complete address (Building, Sector/Locality, City)',
        NULL, NULL,
        '[]'::jsonb, true, true, false, '{"minLength": 5, "maxLength": 300}'::jsonb, 5
      )
    ON CONFLICT (event_id, field_key) DO NOTHING;
  END IF;
END $$;
