import type { PadayatraEventConfig } from '../types/padayatra';

/**
 * Centralized Event Configuration
 * ------------------------------------------------------------
 * Update this single file when official dates, route stops,
 * committee rosters, contact details, or authentic gallery
 * photographs are confirmed for the 2027 Padayatra.
 */
export const eventConfig: PadayatraEventConfig = {
  eventYear: {
    en: '2027',
    mr: '२०२७',
  },

  // Set to true and populate `confirmedDate` only once officially announced.
  eventDateConfirmed: false,
  confirmedDate: null,

  // Controls the registration CTA state across Hero, Navbar, and Registration Preview.
  registrationStatus: 'coming_soon',
  registrationFeeType: 'free',
  registrationMode: 'individual',
  digitalPassEnabledAfterRegistration: true,

  // Schedule remains unannounced until officially confirmed.
  scheduleConfirmed: false,
  scheduleItems: [],

  // Reference route from the previous padayatra; no invented stops or distances.
  route: {
    isReferenceOnly: true,
    upcomingRouteConfirmed: false,
    referenceYearNote: {
      mr: 'मागील वर्षानुसार संदर्भ मार्ग',
      en: "Previous Year's Reference Route",
    },
    startPoint: {
      id: 'airoli-siddhivinayak',
      role: 'start',
      title: {
        mr: 'श्री सिद्धिविनायक मंदिर, सेक्टर ५, ऐरोली',
        en: 'Shri Siddhivinayak Mandir, Sector 5, Airoli',
      },
      locality: {
        mr: 'प्रारंभ स्थळ — नवी मुंबई',
        en: 'Starting Point — Navi Mumbai',
      },
    },
    destinationPoint: {
      id: 'prabhadevi-siddhivinayak',
      role: 'destination',
      title: {
        mr: 'श्री सिद्धिविनायक मंदिर, प्रभादेवी, दादर',
        en: 'Shri Siddhivinayak Mandir, Prabhadevi, Dadar',
      },
      locality: {
        mr: 'गंतव्य स्थळ — मुंबई',
        en: 'Sacred Destination — Mumbai',
      },
    },
    intermediateStops: [],
  },

  // Previous year's committee members are intentionally omitted until 2027 organizers are confirmed.
  committeeConfirmed: false,
  committeeMembers: [],

  // Kept empty so the gallery section remains hidden until authentic event photographs are added.
  gallery: [],

  // Optional announcement banner slot for future official notices.
  announcements: [],

  contact: {
    organizationName: {
      mr: 'अपना फाउंडेशन, ऐरोली',
      en: 'Apna Foundation, Airoli',
    },
    location: {
      mr: 'ऐरोली, नवी मुंबई, महाराष्ट्र',
      en: 'Airoli, Navi Mumbai, Maharashtra',
    },
    email: null,
    phone: null,
    whatsappChannelUrl: null,
    officeAddress: null,
  },

  futureIntegration: {
    supabaseReady: false,
    qrPassPrefix: 'SSNP-2027',
    exportFormats: ['csv', 'xlsx'],
  },
};
