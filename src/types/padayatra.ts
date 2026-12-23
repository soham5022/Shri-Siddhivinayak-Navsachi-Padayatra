export type SupportedLanguage = 'mr' | 'en';

export type RegistrationStatus = 'coming_soon' | 'open' | 'closed';

export interface LocalizedText {
  mr: string;
  en: string;
}

export interface RouteEndpoint {
  id: string;
  role: 'start' | 'destination';
  title: LocalizedText;
  locality: LocalizedText;
}

export interface RouteConfiguration {
  isReferenceOnly: boolean;
  upcomingRouteConfirmed: boolean;
  referenceYearNote: LocalizedText;
  startPoint: RouteEndpoint;
  destinationPoint: RouteEndpoint;
  /**
   * Reserved for future confirmed intermediate stops (Phase 2+).
   * Kept empty until the official upcoming route is announced.
   */
  intermediateStops: Array<{
    id: string;
    name: LocalizedText;
    landmark?: LocalizedText;
  }>;
}

export interface ScheduleSlot {
  id: string;
  timeLabel: LocalizedText;
  title: LocalizedText;
  description?: LocalizedText;
}

export interface CommitteeMember {
  id: string;
  name: LocalizedText;
  designation: LocalizedText;
  photoUrl?: string;
  contact?: string;
  order: number;
}

export interface GalleryPhoto {
  id: string;
  imageUrl: string;
  alt: LocalizedText;
  caption?: LocalizedText;
  year?: string;
}

export interface AnnouncementBanner {
  id: string;
  active: boolean;
  publishedAt?: string;
  title: LocalizedText;
  message: LocalizedText;
}

export interface ContactInfo {
  organizationName: LocalizedText;
  location: LocalizedText;
  email: string | null;
  phone: string | null;
  whatsappChannelUrl: string | null;
  officeAddress: LocalizedText | null;
}

export interface PadayatraEventConfig {
  eventYear: {
    en: string;
    mr: string;
  };
  eventDateConfirmed: boolean;
  confirmedDate: LocalizedText | null;
  registrationStatus: RegistrationStatus;
  registrationFeeType: 'free';
  registrationMode: 'individual';
  digitalPassEnabledAfterRegistration: boolean;
  scheduleConfirmed: boolean;
  scheduleItems: ScheduleSlot[];
  route: RouteConfiguration;
  committeeConfirmed: boolean;
  committeeMembers: CommitteeMember[];
  gallery: GalleryPhoto[];
  announcements: AnnouncementBanner[];
  contact: ContactInfo;
  /**
   * Metadata reserved for Phase 2 Supabase & QR pass integration.
   */
  futureIntegration: {
    supabaseReady: boolean;
    qrPassPrefix: string;
    exportFormats: ReadonlyArray<'csv' | 'xlsx'>;
  };
}

/**
 * Future Phase 2+ Domain Contracts (Not active in Phase 1).
 * Ready for Supabase schema binding without UI rewrites.
 */
export interface FutureParticipantRecord {
  participantId: string;
  fullName: string;
  mobileNumber: string;
  ageGroup?: string;
  locality?: string;
  qrToken: string;
  checkedInAt?: string | null;
  createdAt: string;
}
