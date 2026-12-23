import { eventConfig } from '../config/eventConfig';
import { invokeEdgeFunction, isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AnnouncementRecord,
  DigitalPassPayload,
  EventEdition,
  EventSettings,
  FaqRecord,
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
    edition_label_mr: eventConfig.eventYear.mr,
    edition_label_en: eventConfig.eventYear.en,
    title_mr: '॥ श्री सिद्धिविनायक नवसाची पदयात्रा ॥',
    title_en: '॥ Shri Siddhivinayak Navsachi Padayatra ॥',
    tagline_mr: 'श्रद्धेची वाट, भक्तीचा प्रवास, बाप्पाच्या चरणी संकल्प.',
    tagline_en: "A path of faith, a journey of devotion, a sacred sankalp at Bappa's feet.",
    event_date: null,
    date_confirmed: eventConfig.eventDateConfirmed,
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
    route_is_reference: eventConfig.route.isReferenceOnly,
    route_confirmed: eventConfig.route.upcomingRouteConfirmed,
    route_note_mr: eventConfig.route.referenceYearNote.mr,
    route_note_en: eventConfig.route.referenceYearNote.en,
    schedule_confirmed: eventConfig.scheduleConfirmed,
    committee_confirmed: eventConfig.committeeConfirmed,
    contact_location_mr: eventConfig.contact.location.mr,
    contact_location_en: eventConfig.contact.location.en,
    contact_address_mr: eventConfig.contact.officeAddress?.mr ?? null,
    contact_address_en: eventConfig.contact.officeAddress?.en ?? null,
    contact_phone: eventConfig.contact.phone,
    contact_email: eventConfig.contact.email,
    whatsapp_url: eventConfig.contact.whatsappChannelUrl,
    registration_capacity: null,
    registration_notice_mr: null,
    registration_notice_en: null,
    privacy_notice_mr:
      'नोंदणी केलेली माहिती केवळ पदयात्रेच्या नियोजनासाठी व डिजिटल पास पडताळणीसाठी वापरली जाईल. आधार क्रमांक किंवा अनावश्यक संवेदनशील माहिती संकलित केली जात नाही.',
    privacy_notice_en:
      'Registration details are used solely for Padayatra coordination and digital pass verification. Aadhaar numbers or unnecessary sensitive data are never collected.',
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

  return {
    source: 'fallback',
    event,
    settings,
    routeStops,
    scheduleItems: [],
    announcements: [],
    gallery: [],
    organizers: [],
    guidelines: [],
    faqs: [],
    registrationFields: [],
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
}) {
  return invokeEdgeFunction<{ pass: DigitalPassPayload }>('register-participant', params);
}

export async function recoverDigitalPass(params: {
  eventId?: string;
  mobileNumber: string;
  recoveryPin: string;
  registrationCode?: string;
  fullName?: string;
}) {
  return invokeEdgeFunction<{ pass: DigitalPassPayload }>('recover-pass', params);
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
