import { eventConfig } from '../config/eventConfig';
import { invokeEdgeFunction, isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AnnouncementRecord,
  DigitalPassPayload,
  EventEdition,
  EventSettings,
  FaqRecord,
  GalleryAlbumRecord,
  GalleryItemRecord,
  GuidelineRecord,
  OrganizerRecord,
  PublicEventBundle,
  RegistrationFieldConfig,
  RouteStopRecord,
  ScheduleItemRecord,
} from '../types/database';
import type { SupportedLanguage } from '../types/padayatra';

const ACTIVE_PASS_STORAGE_KEY = 'padayatra_active_pass';

export function buildFallbackBundle(): PublicEventBundle {
  const now = new Date().toISOString();
  const eventId = 'fallback-2027';

  const event: EventEdition = {
    id: eventId,
    slug: 'padayatra-2027',
    edition_year: 2027,
    edition_number: 21,
    edition_label_mr: eventConfig.eventYear.mr,
    edition_label_en: eventConfig.eventYear.en,
    title_mr: '॥ श्री सिद्धिविनायक नवसाची पदयात्रा ॥',
    title_en: 'Shri Siddhivinayak Navsachi Padayatra',
    tagline_mr: 'श्रद्धेची वाट, भक्तीचा प्रवास, बाप्पाच्या चरणी संकल्प.',
    tagline_en: 'Every Step a Prayer. Every Journey a Blessing.',
    promo_tagline_mr: 'नवी मुंबईचा सर्वात मोठा पदयात्रा उत्सव',
    promo_tagline_en: "NAVI MUMBAI'S BIGGEST PADYATRA UTSAV",
    timezone: 'Asia/Kolkata',
    event_date: '2027-11-13T18:00:00+05:30',
    date_confirmed: eventConfig.eventDateConfirmed,
    registration_mode: 'CLOSED',
    registration_status: eventConfig.registrationStatus,
    is_published: true,
    is_current: true,
    is_archived: false,
    pass_code_prefix: eventConfig.futureIntegration.qrPassPrefix,
    created_by: null,
    created_at: now,
    updated_at: now,
  };

  const settings: EventSettings = {
    id: 'fallback-settings-2027',
    event_id: eventId,
    about_lead_mr:
      'श्री सिद्धिविनायक नवसाची पदयात्रा ही श्रद्धा, भक्ती आणि एकतेचा पवित्र प्रवास आहे. श्री गणरायाच्या दर्शनाची आस मनात घेऊन भक्तगण या पदयात्रेत सहभागी होतात. प्रत्येक पाऊल भक्तीचे, प्रत्येक क्षण श्रद्धेचा आणि प्रत्येक संकल्प बाप्पाच्या चरणी अर्पण करण्याचा हा सोहळा आहे.',
    about_lead_en:
      "Shri Siddhivinayak Navsachi Padayatra is a sacred pilgrimage of faith, devotion, and unity. Carrying the heartfelt longing for Shri Ganaraya's darshan, devotees walk together in quiet reverence. Every step is an offering of devotion, every moment steeped in faith, and every sankalp dedicated at the lotus feet of Bappa.",
    about_body_mr:
      'अपना फाउंडेशन, ऐरोली यांच्या माध्यमातून आयोजित या पवित्र पदयात्रेत शिस्त, सेवाभाव आणि भक्तिमय वातावरणाचे विशेष महत्त्व राखले जाते. आगामी २०२७ च्या सोहळ्याची अधिकृत माहिती व वेळापत्रक येथेच प्रसिद्ध केले जाईल.',
    about_body_en:
      'Organized by Apna Foundation, Airoli, Navi Mumbai, the padayatra upholds serene discipline, selfless seva, and an authentic Maharashtrian devotional atmosphere. All confirmed announcements and updates for the upcoming 2027 pilgrimage will be published on this official portal.',
    organizer_name_mr: eventConfig.contact.organizationName.mr,
    organizer_name_en: eventConfig.contact.organizationName.en,
    organizer_desc_mr:
      'अपना फाउंडेशन, ऐरोली ही सामाजिक, सांस्कृतिक व आध्यात्मिक उपक्रमांसाठी कार्यरत असलेली संस्था आहे. श्री सिद्धिविनायक नवसाची पदयात्रेचे संपूर्ण नियोजन व व्यवस्थापन फाउंडेशनमार्फत केले जाते.',
    organizer_desc_en:
      'Apna Foundation, Airoli is dedicated to community service, cultural preservation, and devotional gatherings. The foundation oversees the planning and sacred stewardship of the Shri Siddhivinayak Navsachi Padayatra.',
    founder_name_mr: 'श्री. आनंद कामत',
    founder_name_en: 'Shri Anand Kamat',
    founder_role_mr: 'संस्थापक / अध्यक्ष',
    founder_role_en: 'Founder & President',
    founder_photo_url: null,
    founder_photo_storage_path: null,
    founder_published: true,
    route_is_reference: eventConfig.route.isReferenceOnly,
    route_confirmed: eventConfig.route.upcomingRouteConfirmed,
    route_note_mr:
      'संकेतासाठी Google Maps वर आधारित सुमारे २८.१ किमी (सुमारे ६ तास २४ मिनिटे पायी अंदाज) मार्ग. हे अंदाजित भौगोलिक संदर्भ आहेत; अधिकृत वेळा व अंतिम मार्ग आयोजकांच्या मंजुरीनंतर जाहीर होतील.',
    route_note_en:
      'Approximate 28.1 km reference walking path (approx. 6 hours 24 minutes Google Maps walking estimate). Geographic corridor landmarks are map references only, not guaranteed event timings or rest stops.',
    route_distance_km: 28.1,
    route_duration_mr: 'सुमारे ६ तास २४ मिनिटे (Google Maps पायी अंदाज)',
    route_duration_en: 'Approx. 6 hours 24 minutes (Google Maps walking estimate)',
    route_map_image_url: null,
    google_maps_url:
      'https://www.google.com/maps/dir/?api=1&origin=Shri+Siddhivinayak+Mandir,+Sector+5,+Airoli,+Navi+Mumbai&destination=Shree+Siddhivinayak+Ganapati+Temple,+Prabhadevi,+Mumbai&travelmode=walking',
    gsheet_enabled: false,
    gsheet_spreadsheet_id: null,
    gsheet_worksheet_name: 'Registrations',
    gsheet_summary_worksheet: 'Event Summary',
    gsheet_test_spreadsheet_id: null,
    gsheet_test_worksheet_name: 'TEST_Registrations',
    gsheet_test_summary_worksheet: 'TEST_Event Summary',
    gsheet_last_sync_at: null,
    schedule_confirmed: eventConfig.scheduleConfirmed,
    committee_confirmed: eventConfig.committeeConfirmed,
    contact_location_mr: eventConfig.contact.location.mr,
    contact_location_en: eventConfig.contact.location.en,
    contact_address_mr: eventConfig.contact.officeAddress?.mr ?? null,
    contact_address_en: eventConfig.contact.officeAddress?.en ?? null,
    contact_phone: eventConfig.contact.phone,
    secondary_contact_phone: '+91 8976571622',
    secondary_contact_published: false,
    whatsapp_confirmed: false,
    poster_image_url: null,
    poster_storage_path: null,
    poster_published: false,
    hero_image_url: null,
    about_image_url: null,
    start_temple_image_url: null,
    destination_temple_image_url: null,
    foundation_logo_url: null,
    social_share_image_url: null,
    contact_email: eventConfig.contact.email,
    whatsapp_url: eventConfig.contact.whatsappChannelUrl,
    registration_capacity: null,
    registration_notice_mr: null,
    registration_notice_en: null,
    privacy_notice_mr:
      'नोंदणी केलेली माहिती केवळ पदयात्रेच्या नियोजनासाठी व डिजिटल पास पडताळणीसाठी वापरली जाईल. आधार क्रमांक किंवा अनावश्यक संवेदनशील माहिती संकलित केली जात नाही.',
    privacy_notice_en:
      'Registration details are used solely for Padayatra coordination and digital pass verification. Aadhaar numbers or unnecessary sensitive data are never collected.',
    data_retention_days: 365,
    data_retention_note_mr: null,
    data_retention_note_en: null,
    badge_enabled: true,
    coupon_enabled: true,
    pass_footer_note_mr: null,
    pass_footer_note_en: null,
    registration_tested_at: null,
    qr_verification_tested_at: null,
    created_at: now,
    updated_at: now,
  };

  const routeStops: RouteStopRecord[] = [
    {
      id: eventConfig.route.startPoint.id,
      event_id: eventId,
      stop_role: 'start',
      title_mr: eventConfig.route.startPoint.title.mr,
      title_en: eventConfig.route.startPoint.title.en,
      locality_mr: eventConfig.route.startPoint.locality.mr,
      locality_en: eventConfig.route.startPoint.locality.en,
      landmark_mr: null,
      landmark_en: null,
      estimated_time_mr: null,
      estimated_time_en: null,
      is_reference_only: eventConfig.route.isReferenceOnly,
      is_published: true,
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: eventConfig.route.destinationPoint.id,
      event_id: eventId,
      stop_role: 'destination',
      title_mr: eventConfig.route.destinationPoint.title.mr,
      title_en: eventConfig.route.destinationPoint.title.en,
      locality_mr: eventConfig.route.destinationPoint.locality.mr,
      locality_en: eventConfig.route.destinationPoint.locality.en,
      landmark_mr: null,
      landmark_en: null,
      estimated_time_mr: null,
      estimated_time_en: null,
      is_reference_only: eventConfig.route.isReferenceOnly,
      is_published: true,
      display_order: 2,
      created_at: now,
      updated_at: now,
    },
  ];

  const fallbackFields: RegistrationFieldConfig[] = [
    {
      id: 'fallback-full-name',
      event_id: eventId,
      field_key: 'full_name',
      field_type: 'text',
      label_mr: 'पूर्ण नाव',
      label_en: 'Full Name',
      placeholder_mr: 'उदा. सोहम राजेश मगर',
      placeholder_en: 'e.g. Soham Rajesh Magar',
      help_text_mr: 'डिजिटल पासवर हेच नाव दिसेल.',
      help_text_en: 'This name will appear on your official digital pass.',
      options: [],
      is_required: true,
      is_enabled: true,
      is_system: true,
      validation_rules: { minLength: 2, maxLength: 120 },
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'fallback-gender',
      event_id: eventId,
      field_key: 'gender',
      field_type: 'radio',
      label_mr: 'लिंग',
      label_en: 'Gender',
      placeholder_mr: 'लिंग निवडा',
      placeholder_en: 'Select gender',
      help_text_mr: null,
      help_text_en: null,
      options: [
        { value: 'male', label_mr: 'पुरुष', label_en: 'Male' },
        { value: 'female', label_mr: 'स्त्री', label_en: 'Female' },
      ],
      is_required: true,
      is_enabled: true,
      is_system: false,
      validation_rules: {},
      display_order: 2,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'fallback-age',
      event_id: eventId,
      field_key: 'age',
      field_type: 'number',
      label_mr: 'वय',
      label_en: 'Age',
      placeholder_mr: 'उदा. २५',
      placeholder_en: 'e.g. 25',
      help_text_mr: '१८ वर्षांखालील सहभागींसाठी पालकांची संमती आवश्यक राहील.',
      help_text_en: 'Guardian consent is required for participants under 18 years.',
      options: [],
      is_required: true,
      is_enabled: true,
      is_system: false,
      validation_rules: { min: 1, max: 120 },
      display_order: 3,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'fallback-mobile',
      event_id: eventId,
      field_key: 'mobile_number',
      field_type: 'tel',
      label_mr: 'मोबाईल क्रमांक',
      label_en: 'Mobile Number',
      placeholder_mr: '१० अंकी मोबाईल क्रमांक',
      placeholder_en: '10-digit mobile number',
      help_text_mr: 'प्रत्येक भक्तासाठी स्वतंत्र मोबाईल क्रमांक आवश्यक.',
      help_text_en: 'A unique 10-digit mobile number is required per devotee.',
      options: [],
      is_required: true,
      is_enabled: true,
      is_system: true,
      validation_rules: { pattern: '^[6-9][0-9]{9}$' },
      display_order: 4,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'fallback-address',
      event_id: eventId,
      field_key: 'address',
      field_type: 'textarea',
      label_mr: 'पत्ता',
      label_en: 'Address',
      placeholder_mr: 'संपूर्ण पत्ता (घर क्रमांक, सेक्टर/विभाग, शहर)',
      placeholder_en: 'Complete address (Building, Sector/Locality, City)',
      help_text_mr: null,
      help_text_en: null,
      options: [],
      is_required: true,
      is_enabled: true,
      is_system: false,
      validation_rules: { minLength: 5, maxLength: 300 },
      display_order: 5,
      created_at: now,
      updated_at: now,
    },
  ];

  return {
    source: 'fallback',
    event,
    settings,
    routeStops,
    scheduleItems: [],
    announcements: [],
    galleryAlbums: [],
    gallery: [],
    organizers: [],
    guidelines: [],
    faqs: [],
    registrationFields: fallbackFields,
  };
}

export async function fetchActivePublicEvent(slug?: string): Promise<PublicEventBundle> {
  if (!isSupabaseConfigured || !supabase) {
    return buildFallbackBundle();
  }

  try {
    let query = supabase
      .from('events')
      .select('*')
      .eq('is_published', true);

    if (slug) {
      query = query.eq('slug', slug);
    } else {
      query = query.eq('is_current', true);
    }

    let { data: eventRow, error } = await query.maybeSingle();

    if (!eventRow && !slug) {
      const latestPublished = await supabase
        .from('events')
        .select('*')
        .eq('is_published', true)
        .eq('is_archived', false)
        .order('edition_year', { ascending: false })
        .limit(1)
        .maybeSingle();
      eventRow = latestPublished.data;
      error = latestPublished.error;
    }

    if (error || !eventRow) {
      return buildFallbackBundle();
    }

    const event = eventRow as EventEdition;
    const eid = event.id;

    const [
      settingsRes,
      routeRes,
      scheduleRes,
      announcementsRes,
      galleryAlbumsRes,
      galleryRes,
      organizersRes,
      guidelinesRes,
      faqsRes,
      fieldsRes,
    ] = await Promise.all([
      supabase.from('event_settings').select('*').eq('event_id', eid).maybeSingle(),
      supabase
        .from('route_stops')
        .select('*')
        .eq('event_id', eid)
        .eq('is_published', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('event_schedule')
        .select('*')
        .eq('event_id', eid)
        .eq('is_published', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('announcements')
        .select('*')
        .eq('event_id', eid)
        .eq('is_active', true)
        .order('published_at', { ascending: false }),
      supabase
        .from('gallery_albums')
        .select('*')
        .eq('event_id', eid)
        .eq('is_published', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('gallery')
        .select('*')
        .eq('event_id', eid)
        .eq('is_published', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('organizers')
        .select('*')
        .eq('event_id', eid)
        .eq('is_published', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('guidelines')
        .select('*')
        .eq('event_id', eid)
        .eq('is_published', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('faqs')
        .select('*')
        .eq('event_id', eid)
        .eq('is_published', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('registration_fields')
        .select('*')
        .eq('event_id', eid)
        .eq('is_enabled', true)
        .order('display_order', { ascending: true }),
    ]);

    const fallback = buildFallbackBundle();

    return {
      source: 'supabase',
      event,
      settings: (settingsRes.data as EventSettings | null) ?? {
        ...fallback.settings,
        event_id: eid,
      },
      routeStops: (routeRes.data as RouteStopRecord[] | null) ?? [],
      scheduleItems: (scheduleRes.data as ScheduleItemRecord[] | null) ?? [],
      announcements: (announcementsRes.data as AnnouncementRecord[] | null) ?? [],
      galleryAlbums: (galleryAlbumsRes.data as GalleryAlbumRecord[] | null) ?? [],
      gallery: (galleryRes.data as GalleryItemRecord[] | null) ?? [],
      organizers: (organizersRes.data as OrganizerRecord[] | null) ?? [],
      guidelines: (guidelinesRes.data as GuidelineRecord[] | null) ?? [],
      faqs: (faqsRes.data as FaqRecord[] | null) ?? [],
      registrationFields: (fieldsRes.data as RegistrationFieldConfig[] | null) ?? [],
    };
  } catch {
    return buildFallbackBundle();
  }
}

export async function submitPublicRegistration(params: {
  eventId: string;
  values: Record<string, string | boolean>;
  recoveryPin: string;
  consentAccepted: boolean;
  language: SupportedLanguage;
  honeypot?: string;
  guardianName?: string;
  guardianMobile?: string;
  guardianConsent?: boolean;
  sandboxMode?: boolean;
  accessToken?: string;
}) {
  const { accessToken, ...payload } = params;
  return invokeEdgeFunction<{ pass: DigitalPassPayload }>(
    'register-participant',
    payload,
    accessToken
  );
}

export async function recoverDigitalPass(params: {
  eventId?: string;
  mobileNumber: string;
  recoveryPin: string;
  registrationCode?: string;
  fullName?: string;
  sandboxMode?: boolean;
  accessToken?: string;
}) {
  const { accessToken, ...payload } = params;
  return invokeEdgeFunction<{ pass: DigitalPassPayload }>('recover-pass', payload, accessToken);
}

export function saveActivePassToSession(pass: DigitalPassPayload): void {
  try {
    window.sessionStorage.setItem(ACTIVE_PASS_STORAGE_KEY, JSON.stringify(pass));
  } catch {
    // Ignore storage quota or private mode issues
  }
}

export function loadActivePassFromSession(): DigitalPassPayload | null {
  try {
    const raw = window.sessionStorage.getItem(ACTIVE_PASS_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DigitalPassPayload;
  } catch {
    return null;
  }
}

export function clearActivePassFromSession(): void {
  try {
    window.sessionStorage.removeItem(ACTIVE_PASS_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
