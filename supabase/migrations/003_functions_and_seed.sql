-- ============================================================================
-- 003_functions_and_seed.sql
-- Server-side PostgreSQL functions (edition cloning, rate limiting) & honest seed
-- ============================================================================

-- Atomic rate limit check (invoked via service_role Edge Functions)
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_bucket_key text,
  p_max_hits integer,
  p_window_seconds integer
)
RETURNS TABLE(allowed boolean, current_hits integer, retry_after_seconds integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_record public.rate_limits%ROWTYPE;
  v_elapsed integer;
BEGIN
  INSERT INTO public.rate_limits (bucket_key, hit_count, window_start)
  VALUES (p_bucket_key, 1, v_now)
  ON CONFLICT (bucket_key) DO UPDATE
  SET
    hit_count = CASE
      WHEN EXTRACT(EPOCH FROM (v_now - public.rate_limits.window_start)) >= p_window_seconds THEN 1
      ELSE public.rate_limits.hit_count + 1
    END,
    window_start = CASE
      WHEN EXTRACT(EPOCH FROM (v_now - public.rate_limits.window_start)) >= p_window_seconds THEN v_now
      ELSE public.rate_limits.window_start
    END
  RETURNING * INTO v_record;

  v_elapsed := GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (v_now - v_record.window_start)))::integer);

  IF v_record.hit_count > p_max_hits THEN
    RETURN QUERY SELECT false, v_record.hit_count, GREATEST(1, p_window_seconds - v_elapsed);
  ELSE
    RETURN QUERY SELECT true, v_record.hit_count, 0;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.check_rate_limit(text, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, integer, integer) TO service_role;

-- Clone non-sensitive configuration from a prior edition into a new annual edition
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
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_event_id uuid;
  v_src public.events%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only active administrators can create or clone annual editions.';
  END IF;

  SELECT * INTO v_src FROM public.events WHERE id = p_source_event_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Source event edition not found.';
  END IF;

  INSERT INTO public.events (
    slug,
    edition_year,
    edition_label_mr,
    edition_label_en,
    title_mr,
    title_en,
    tagline_mr,
    tagline_en,
    event_date,
    date_confirmed,
    registration_status,
    is_published,
    is_current,
    is_archived,
    pass_code_prefix,
    created_by
  )
  VALUES (
    p_slug,
    p_edition_year,
    p_edition_label_mr,
    p_edition_label_en,
    p_title_mr,
    p_title_en,
    v_src.tagline_mr,
    v_src.tagline_en,
    NULL,
    false,
    'coming_soon',
    false,
    false,
    false,
    p_pass_code_prefix,
    (select auth.uid())
  )
  RETURNING id INTO v_new_event_id;

  IF p_copy_settings THEN
    INSERT INTO public.event_settings (
      event_id,
      about_lead_mr, about_lead_en,
      about_body_mr, about_body_en,
      organizer_name_mr, organizer_name_en,
      organizer_desc_mr, organizer_desc_en,
      route_is_reference, route_confirmed, route_note_mr, route_note_en,
      schedule_confirmed, committee_confirmed,
      contact_location_mr, contact_location_en,
      contact_address_mr, contact_address_en,
      contact_phone, contact_email, whatsapp_url,
      registration_capacity, registration_notice_mr, registration_notice_en,
      privacy_notice_mr, privacy_notice_en,
      badge_enabled, coupon_enabled,
      pass_footer_note_mr, pass_footer_note_en
    )
    SELECT
      v_new_event_id,
      about_lead_mr, about_lead_en,
      about_body_mr, about_body_en,
      organizer_name_mr, organizer_name_en,
      organizer_desc_mr, organizer_desc_en,
      true, false, route_note_mr, route_note_en,
      false, false,
      contact_location_mr, contact_location_en,
      contact_address_mr, contact_address_en,
      contact_phone, contact_email, whatsapp_url,
      registration_capacity, registration_notice_mr, registration_notice_en,
      privacy_notice_mr, privacy_notice_en,
      badge_enabled, coupon_enabled,
      pass_footer_note_mr, pass_footer_note_en
    FROM public.event_settings
    WHERE event_id = p_source_event_id;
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
    FROM public.registration_fields
    WHERE event_id = p_source_event_id;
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
    FROM public.route_stops
    WHERE event_id = p_source_event_id;
  END IF;

  IF p_copy_schedule THEN
    INSERT INTO public.event_schedule (
      event_id, time_label_mr, time_label_en, title_mr, title_en,
      description_mr, description_en, location_mr, location_en,
      is_published, display_order
    )
    SELECT
      v_new_event_id, time_label_mr, time_label_en, title_mr, title_en,
      description_mr, description_en, location_mr, location_en,
      false, display_order
    FROM public.event_schedule
    WHERE event_id = p_source_event_id;
  END IF;

  IF p_copy_guidelines THEN
    INSERT INTO public.guidelines (
      event_id, category, title_mr, title_en, body_mr, body_en,
      is_published, display_order
    )
    SELECT
      v_new_event_id, category, title_mr, title_en, body_mr, body_en,
      is_published, display_order
    FROM public.guidelines
    WHERE event_id = p_source_event_id;
  END IF;

  IF p_copy_faqs THEN
    INSERT INTO public.faqs (
      event_id, question_mr, question_en, answer_mr, answer_en,
      is_published, display_order
    )
    SELECT
      v_new_event_id, question_mr, question_en, answer_mr, answer_en,
      is_published, display_order
    FROM public.faqs
    WHERE event_id = p_source_event_id;
  END IF;

  IF p_copy_organizers THEN
    INSERT INTO public.organizers (
      event_id, name_mr, name_en, designation_mr, designation_en,
      photo_url, photo_storage_path, contact_phone, is_published, display_order
    )
    SELECT
      v_new_event_id, name_mr, name_en, designation_mr, designation_en,
      photo_url, photo_storage_path, contact_phone, false, display_order
    FROM public.organizers
    WHERE event_id = p_source_event_id;
  END IF;

  INSERT INTO public.audit_logs (event_id, actor_id, actor_role, action, entity_type, entity_id, details)
  VALUES (
    v_new_event_id,
    (select auth.uid()),
    'admin',
    'edition_cloned',
    'events',
    v_new_event_id::text,
    jsonb_build_object('source_event_id', p_source_event_id, 'edition_year', p_edition_year)
  );

  RETURN v_new_event_id;
END;
$$;

REVOKE ALL ON FUNCTION public.clone_event_edition(uuid, text, integer, text, text, text, text, text, boolean, boolean, boolean, boolean, boolean, boolean, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.clone_event_edition(uuid, text, integer, text, text, text, text, text, boolean, boolean, boolean, boolean, boolean, boolean, boolean) TO authenticated;

-- ============================================================================
-- Honest Initial Seed: 2027 Edition
-- Strictly obeys Missing Information Policy:
--   * event_date = NULL, date_confirmed = false
--   * registration_status = 'coming_soon'
--   * No fabricated dates, routes, schedules, committee members, contacts, or stats
-- ============================================================================

DO $$
DECLARE
  v_event_id uuid;
BEGIN
  INSERT INTO public.events (
    slug,
    edition_year,
    edition_label_mr,
    edition_label_en,
    title_mr,
    title_en,
    tagline_mr,
    tagline_en,
    event_date,
    date_confirmed,
    registration_status,
    is_published,
    is_current,
    is_archived,
    pass_code_prefix
  )
  VALUES (
    'padayatra-2027',
    2027,
    '२०२७',
    '2027',
    '॥ श्री सिद्धिविनायक नवसाची पदयात्रा ॥',
    '॥ Shri Siddhivinayak Navsachi Padayatra ॥',
    'श्रद्धेची वाट, भक्तीचा प्रवास, बाप्पाच्या चरणी संकल्प.',
    'A path of faith, a journey of devotion, a sacred sankalp at Bappa''s feet.',
    NULL,
    false,
    'coming_soon',
    true,
    true,
    false,
    'SSNP-2027'
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_event_id FROM public.events WHERE slug = 'padayatra-2027';

  IF v_event_id IS NOT NULL THEN
    INSERT INTO public.event_settings (
      event_id,
      about_lead_mr,
      about_lead_en,
      about_body_mr,
      about_body_en,
      organizer_name_mr,
      organizer_name_en,
      organizer_desc_mr,
      organizer_desc_en,
      route_is_reference,
      route_confirmed,
      route_note_mr,
      route_note_en,
      schedule_confirmed,
      committee_confirmed,
      contact_location_mr,
      contact_location_en,
      contact_phone,
      contact_email,
      whatsapp_url,
      privacy_notice_mr,
      privacy_notice_en,
      badge_enabled,
      coupon_enabled
    )
    VALUES (
      v_event_id,
      'श्री सिद्धिविनायक नवसाची पदयात्रा ही श्रद्धा, भक्ती आणि एकतेचा पवित्र प्रवास आहे. श्री गणरायाच्या दर्शनाची आस मनात घेऊन भक्तगण या पदयात्रेत सहभागी होतात. प्रत्येक पाऊल भक्तीचे, प्रत्येक क्षण श्रद्धेचा आणि प्रत्येक संकल्प बाप्पाच्या चरणी अर्पण करण्याचा हा सोहळा आहे.',
      'Shri Siddhivinayak Navsachi Padayatra is a sacred pilgrimage of faith, devotion, and unity. Carrying the heartfelt longing for Shri Ganaraya''s darshan, devotees walk together in quiet reverence. Every step is an offering of devotion, every moment steeped in faith, and every sankalp dedicated at the lotus feet of Bappa.',
      'अपना फाउंडेशन, ऐरोली यांच्या माध्यमातून आयोजित या पवित्र पदयात्रेत शिस्त, सेवाभाव आणि भक्तिमय वातावरणाचे विशेष महत्त्व राखले जाते. आगामी २०२७ च्या सोहळ्याची अधिकृत माहिती व वेळापत्रक येथेच प्रसिद्ध केले जाईल.',
      'Organized by Apna Foundation, Airoli, Navi Mumbai, the padayatra upholds serene discipline, selfless seva, and an authentic Maharashtrian devotional atmosphere. All confirmed announcements and updates for the upcoming 2027 pilgrimage will be published on this official portal.',
      'अपना फाउंडेशन, ऐरोली',
      'Apna Foundation, Airoli',
      'अपना फाउंडेशन, ऐरोली ही सामाजिक, सांस्कृतिक व आध्यात्मिक उपक्रमांसाठी कार्यरत असलेली संस्था आहे. श्री सिद्धिविनायक नवसाची पदयात्रेचे संपूर्ण नियोजन व व्यवस्थापन फाउंडेशनमार्फत केले जाते.',
      'Apna Foundation, Airoli is dedicated to community service, cultural preservation, and devotional gatherings. The foundation oversees the planning and sacred stewardship of the Shri Siddhivinayak Navsachi Padayatra.',
      true,
      false,
      'मागील वर्षानुसार संदर्भ मार्ग',
      'Previous Year''s Reference Route',
      false,
      false,
      'ऐरोली, नवी मुंबई, महाराष्ट्र',
      'Airoli, Navi Mumbai, Maharashtra',
      NULL,
      NULL,
      NULL,
      'नोंदणी केलेली माहिती केवळ पदयात्रेच्या नियोजनासाठी व डिजिटल पास पडताळणीसाठी वापरली जाईल. आधार क्रमांक किंवा अनावश्यक संवेदनशील माहिती संकलित केली जात नाही.',
      'Registration details are used solely for Padayatra coordination and digital pass verification. Aadhaar numbers or unnecessary sensitive data are never collected.',
      true,
      true
    )
    ON CONFLICT (event_id) DO NOTHING;

    -- Reference route endpoints preserved from existing landing page (no fabricated stops)
    IF NOT EXISTS (SELECT 1 FROM public.route_stops WHERE event_id = v_event_id) THEN
      INSERT INTO public.route_stops (
        event_id, stop_role, title_mr, title_en, locality_mr, locality_en, is_reference_only, is_published, display_order
      )
      VALUES
        (
          v_event_id,
          'start',
          'श्री सिद्धिविनायक मंदिर, सेक्टर ५, ऐरोली',
          'Shri Siddhivinayak Mandir, Sector 5, Airoli',
          'प्रारंभ स्थळ — नवी मुंबई',
          'Starting Point — Navi Mumbai',
          true,
          true,
          1
        ),
        (
          v_event_id,
          'destination',
          'श्री सिद्धिविनायक मंदिर, प्रभादेवी, दादर',
          'Shri Siddhivinayak Mandir, Prabhadevi, Dadar',
          'गंतव्य स्थळ — मुंबई',
          'Sacred Destination — Mumbai',
          true,
          true,
          2
        );
    END IF;

    -- Default configurable registration form schema (registration itself remains coming_soon)
    INSERT INTO public.registration_fields (
      event_id, field_key, field_type, label_mr, label_en,
      placeholder_mr, placeholder_en, help_text_mr, help_text_en,
      options, is_required, is_enabled, is_system, validation_rules, display_order
    )
    VALUES
      (
        v_event_id, 'full_name', 'text', 'पूर्ण नाव', 'Full Name',
        'उदा. सोहम राजेश मगर', 'e.g. Soham Rajesh Magar',
        'डिजिटल पासवर हेच नाव दिसेल.', 'This name will appear on your digital pass.',
        '[]'::jsonb, true, true, true, '{"minLength": 2, "maxLength": 120}'::jsonb, 1
      ),
      (
        v_event_id, 'mobile_number', 'tel', 'मोबाईल क्रमांक', 'Mobile Number',
        '१० अंकी मोबाईल क्रमांक', '10-digit mobile number',
        'प्रत्येक भक्तासाठी स्वतंत्र मोबाईल क्रमांक आवश्यक.', 'A unique mobile number is required per devotee.',
        '[]'::jsonb, true, true, true, '{"pattern": "^[6-9][0-9]{9}$"}'::jsonb, 2
      ),
      (
        v_event_id, 'locality', 'text', 'विभाग / शहर', 'Locality / City',
        'उदा. सेक्टर ५, ऐरोली', 'e.g. Sector 5, Airoli',
        NULL, NULL,
        '[]'::jsonb, false, true, false, '{"maxLength": 120}'::jsonb, 3
      ),
      (
        v_event_id, 'age_group', 'select', 'वयोगट', 'Age Group',
        'वयोगट निवडा', 'Select age group',
        NULL, NULL,
        '[
          {"value": "under_18", "label_mr": "१८ वर्षांखालील", "label_en": "Under 18"},
          {"value": "18_35", "label_mr": "१८ ते ३५ वर्षे", "label_en": "18 to 35 years"},
          {"value": "36_55", "label_mr": "३६ ते ५५ वर्षे", "label_en": "36 to 55 years"},
          {"value": "56_plus", "label_mr": "५६ वर्षे वरील", "label_en": "56 years & above"}
        ]'::jsonb,
        false, true, false, '{}'::jsonb, 4
      ),
      (
        v_event_id, 'emergency_contact', 'tel', 'आपत्कालीन संपर्क क्रमांक', 'Emergency Contact Number',
        'कुटुंबातील व्यक्तीचा १० अंकी क्रमांक', '10-digit family contact number',
        NULL, NULL,
        '[]'::jsonb, false, true, false, '{"pattern": "^[6-9][0-9]{9}$"}'::jsonb, 5
      ),
      (
        v_event_id, 'email', 'email', 'ईमेल पत्ता (ऐच्छिक)', 'Email Address (Optional)',
        'name@example.com', 'name@example.com',
        NULL, NULL,
        '[]'::jsonb, false, true, false, '{}'::jsonb, 6
      )
    ON CONFLICT (event_id, field_key) DO NOTHING;
  END IF;
END $$;
