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

  // Treated as provisional poster data until an authorized Admin approves/confirms the date.
  eventDateConfirmed: false,
  confirmedDate: {
    mr: 'शनिवार, १३ नोव्हेंबर २०२७ • सायं. ६:०० वा. पासून',
    en: 'Saturday, 13 November 2027 • 6:00 PM IST onwards',
  },

  // Controls the registration CTA state across Hero, Navbar, and Registration Preview.
  registrationStatus: 'coming_soon',
  registrationFeeType: 'free',
  registrationMode: 'individual',
  digitalPassEnabledAfterRegistration: true,

  // Schedule remains unapproved publicly until administrator sets schedule_confirmed = true.
  scheduleConfirmed: false,
  scheduleItems: [
    {
      id: 'ganesh-pooja',
      timeLabel: { mr: 'चरण १', en: 'Programme I' },
      title: { mr: 'श्री गणेश पूजन', en: 'Ganesh Pooja' },
      description: {
        mr: 'संध्याकाळी ६:०० वा. पासून प्रारंभिक विधीवत पूजन व प्रार्थना.',
        en: 'Sacred Ganesh Pooja ceremonies from 6:00 PM IST onwards.',
      },
    },
    {
      id: 'prasad',
      timeLabel: { mr: 'चरण २', en: 'Programme II' },
      title: { mr: 'प्रसाद', en: 'Prasad' },
      description: {
        mr: 'सर्व भाविकांसाठी पवित्र प्रसाद वितरण.',
        en: 'Sacred Prasad distribution for assembled devotees.',
      },
    },
    {
      id: 'padayatra-arambh',
      timeLabel: { mr: 'चरण ३', en: 'Programme III' },
      title: { mr: 'पदयात्रा आरंभ', en: 'Padayatra Arambh' },
      description: {
        mr: 'श्री सिद्धिविनायक मंदिर, प्रभादेवी, दादरकडे पवित्र पायी प्रस्थान.',
        en: 'Sacred barefoot devotional walk towards Shri Siddhivinayak Mandir, Prabhadevi, Dadar.',
      },
    },
  ],

  // Reference route from the previous padayatra; schematic until official route is confirmed.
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

  // Organizer founder identity is supplied; additional committee members remain hidden until confirmed.
  committeeConfirmed: false,
  committeeMembers: [],

  // Kept empty so the gallery section remains hidden until authentic event photographs are added.
  gallery: [],

  // Optional announcement banner slot for future official notices.
  announcements: [],

  contact: {
    organizationName: {
      mr: 'अपना फाउंडेशन, ऐरोली आयोजित (रजि.)',
      en: 'Apna Foundation, Airoli (Registered)',
    },
    location: {
      mr: 'ऐरोली, नवी मुंबई, महाराष्ट्र',
      en: 'Airoli, Navi Mumbai, Maharashtra',
    },
    email: null,
    phone: '+91 8433716465',
    whatsappChannelUrl: null,
    officeAddress: null,
  },

  futureIntegration: {
    supabaseReady: false,
    qrPassPrefix: 'SSNP-2027',
    exportFormats: ['csv', 'xlsx'],
  },
};
