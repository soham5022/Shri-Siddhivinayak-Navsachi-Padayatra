export type StaffRole = 'super_admin' | 'event_admin' | 'volunteer';

export function isAdminRole(role: StaffRole | null | undefined): boolean {
  return role === 'super_admin' || role === 'event_admin';
}

export type EditionRegistrationStatus = 'coming_soon' | 'open' | 'closed';

export type RegistrationMode = 'CLOSED' | 'TEST' | 'LIVE';

export type RecordEnvironment = 'live' | 'test';

export type ParticipantStatus = 'pending' | 'confirmed' | 'cancelled';

export type PassStatus = 'active' | 'revoked';

export type FieldType =
  | 'text'
  | 'tel'
  | 'email'
  | 'number'
  | 'select'
  | 'radio'
  | 'textarea'
  | 'checkbox';

export interface SelectOption {
  value: string;
  label_mr: string;
  label_en: string;
}

export interface ValidationRules {
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
}

export interface EventEdition {
  id: string;
  slug: string;
  edition_year: number;
  edition_number?: number;
  edition_label_mr: string;
  edition_label_en: string;
  title_mr: string;
  title_en: string;
  tagline_mr: string;
  tagline_en: string;
  promo_tagline_mr?: string;
  promo_tagline_en?: string;
  timezone?: string;
  event_date: string | null;
  date_confirmed: boolean;
  registration_mode?: RegistrationMode;
  registration_status: EditionRegistrationStatus;
  is_published: boolean;
  is_current: boolean;
  is_archived: boolean;
  pass_code_prefix: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventSettings {
  id: string;
  event_id: string;
  about_lead_mr: string;
  about_lead_en: string;
  about_body_mr: string;
  about_body_en: string;
  organizer_name_mr: string;
  organizer_name_en: string;
  organizer_desc_mr: string;
  organizer_desc_en: string;
  route_is_reference: boolean;
  route_confirmed: boolean;
  route_note_mr: string;
  route_note_en: string;
  route_distance_km?: number | null;
  route_duration_mr?: string | null;
  route_duration_en?: string | null;
  route_map_image_url?: string | null;
  google_maps_url?: string | null;
  gsheet_enabled?: boolean;
  gsheet_spreadsheet_id?: string | null;
  gsheet_worksheet_name?: string | null;
  gsheet_summary_worksheet?: string | null;
  gsheet_test_spreadsheet_id?: string | null;
  gsheet_test_worksheet_name?: string | null;
  gsheet_test_summary_worksheet?: string | null;
  gsheet_last_sync_at?: string | null;
  schedule_confirmed: boolean;
  committee_confirmed: boolean;
  contact_location_mr: string;
  contact_location_en: string;
  contact_address_mr: string | null;
  contact_address_en: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  whatsapp_url: string | null;
  registration_capacity: number | null;
  registration_notice_mr: string | null;
  registration_notice_en: string | null;
  privacy_notice_mr: string | null;
  privacy_notice_en: string | null;
  badge_enabled: boolean;
  coupon_enabled: boolean;
  pass_footer_note_mr: string | null;
  pass_footer_note_en: string | null;
  registration_tested_at: string | null;
  qr_verification_tested_at: string | null;
  founder_name_mr?: string;
  founder_name_en?: string;
  founder_role_mr?: string;
  founder_role_en?: string;
  founder_photo_url?: string | null;
  founder_photo_storage_path?: string | null;
  founder_published?: boolean;
  secondary_contact_phone?: string | null;
  secondary_contact_published?: boolean;
  whatsapp_confirmed?: boolean;
  poster_image_url?: string | null;
  poster_storage_path?: string | null;
  poster_published?: boolean;
  hero_image_url?: string | null;
  hero_focal_point?: string | null;
  about_image_url?: string | null;
  pooja_image_url?: string | null;
  devotees_image_url?: string | null;
  start_temple_image_url?: string | null;
  destination_temple_image_url?: string | null;
  foundation_logo_url?: string | null;
  social_share_image_url?: string | null;
  section_visibility?: Record<string, boolean> | null;
  data_retention_days?: number;
  data_retention_note_mr?: string | null;
  data_retention_note_en?: string | null;
  created_at: string;
  updated_at: string;
}

export interface RegistrationFieldConfig {
  id: string;
  event_id: string;
  field_key: string;
  field_type: FieldType;
  label_mr: string;
  label_en: string;
  placeholder_mr: string | null;
  placeholder_en: string | null;
  help_text_mr: string | null;
  help_text_en: string | null;
  options: SelectOption[];
  is_required: boolean;
  is_enabled: boolean;
  is_system: boolean;
  validation_rules: ValidationRules;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface ParticipantRecord {
  id: string;
  event_id: string;
  record_environment?: RecordEnvironment;
  registration_code: string;
  full_name: string;
  mobile_number: string;
  email: string | null;
  locality: string | null;
  age?: number | null;
  age_group: string | null;
  gender: string | null;
  address?: string | null;
  emergency_contact: string | null;
  is_minor?: boolean;
  guardian_name?: string | null;
  guardian_mobile?: string | null;
  guardian_consent?: boolean;
  status: ParticipantStatus;
  consent_accepted: boolean;
  consent_accepted_at: string;
  language_preference: 'mr' | 'en';
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ParticipantResponseRecord {
  id: string;
  event_id: string;
  participant_id: string;
  field_id: string | null;
  field_key: string;
  response_value: string;
  created_at: string;
  updated_at: string;
}

export interface DigitalPassRecord {
  id: string;
  event_id: string;
  participant_id: string;
  registration_code: string;
  pass_status: PassStatus;
  reissued_count: number;
  last_issued_at: string;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRecord {
  id: string;
  event_id: string;
  participant_id: string;
  checked_in_by: string;
  checked_in_at: string;
  checkpoint_name: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DistributionRecord {
  id: string;
  event_id: string;
  participant_id: string;
  item_type: 'badge' | 'coupon';
  distributed_by: string;
  distributed_at: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementRecord {
  id: string;
  event_id: string;
  title_mr: string;
  title_en: string;
  message_mr: string;
  message_en: string;
  priority: 'normal' | 'important' | 'urgent';
  is_active: boolean;
  published_at: string;
  expires_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface GalleryAlbumRecord {
  id: string;
  event_id: string;
  event_year: number | null;
  year_label: string | null;
  title_mr: string;
  title_en: string;
  description_mr: string | null;
  description_en: string | null;
  cover_photo_id: string | null;
  display_order: number;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface GalleryItemRecord {
  id: string;
  event_id: string;
  album_id?: string | null;
  event_year?: number | null;
  storage_path: string | null;
  thumbnail_storage_path?: string | null;
  storage_bucket?: 'padayatra-media' | 'padayatra-gallery-private';
  image_url: string;
  thumbnail_url?: string | null;
  alt_mr: string;
  alt_en: string;
  caption_mr: string | null;
  caption_en: string | null;
  edition_year_label: string | null;
  is_featured?: boolean;
  aspect_ratio?: number | null;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface OrganizerRecord {
  id: string;
  event_id: string;
  name_mr: string;
  name_en: string;
  designation_mr: string;
  designation_en: string;
  photo_url: string | null;
  photo_storage_path: string | null;
  contact_phone: string | null;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface ScheduleItemRecord {
  id: string;
  event_id: string;
  time_label_mr: string;
  time_label_en: string;
  title_mr: string;
  title_en: string;
  description_mr: string | null;
  description_en: string | null;
  location_mr: string | null;
  location_en: string | null;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface RouteStopRecord {
  id: string;
  event_id: string;
  stop_role: 'start' | 'intermediate' | 'destination';
  title_mr: string;
  title_en: string;
  locality_mr: string;
  locality_en: string;
  landmark_mr: string | null;
  landmark_en: string | null;
  estimated_time_mr: string | null;
  estimated_time_en: string | null;
  is_reference_only: boolean;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface GuidelineRecord {
  id: string;
  event_id: string;
  category: 'general' | 'health' | 'discipline' | 'safety';
  title_mr: string;
  title_en: string;
  body_mr: string;
  body_en: string;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface FaqRecord {
  id: string;
  event_id: string;
  question_mr: string;
  question_en: string;
  answer_mr: string;
  answer_en: string;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface StaffProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  assigned_checkpoint: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StaffWithRole extends StaffProfile {
  role: StaffRole;
}

export interface AuditLogRecord {
  id: string;
  event_id: string | null;
  actor_id: string | null;
  actor_role: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface DigitalPassPayload {
  registrationCode: string;
  recordEnvironment?: RecordEnvironment;
  qrPayload?: string;
  participantName: string;
  status: ParticipantStatus;
  passStatus: PassStatus;
  issuedAt: string;
  eventId: string;
  editionNumber?: number;
  eventTitleMr: string;
  eventTitleEn: string;
  editionLabelMr: string;
  editionLabelEn: string;
  eventDate: string | null;
  dateConfirmed: boolean;
  organizerNameMr: string;
  organizerNameEn: string;
  footerNoteMr: string | null;
  footerNoteEn: string | null;
}

export interface VolunteerVerificationResult {
  participantId: string;
  registrationCode: string;
  recordEnvironment?: RecordEnvironment;
  fullName: string;
  participantStatus: ParticipantStatus;
  passStatus: PassStatus;
  checkedIn: boolean;
  checkedInAt: string | null;
  badgeEnabled: boolean;
  badgeDistributed: boolean;
  badgeDistributedAt: string | null;
  couponEnabled: boolean;
  couponDistributed: boolean;
  couponDistributedAt: string | null;
}

export interface PublicEventBundle {
  source: 'supabase' | 'fallback';
  event: EventEdition;
  settings: EventSettings;
  routeStops: RouteStopRecord[];
  scheduleItems: ScheduleItemRecord[];
  announcements: AnnouncementRecord[];
  galleryAlbums: GalleryAlbumRecord[];
  gallery: GalleryItemRecord[];
  organizers: OrganizerRecord[];
  guidelines: GuidelineRecord[];
  faqs: FaqRecord[];
  registrationFields: RegistrationFieldConfig[];
}

export type SheetSyncOperationType =
  | 'upsert_registration'
  | 'update_status'
  | 'update_attendance'
  | 'update_distribution'
  | 'anonymize_delete';

export type SheetSyncStatus = 'pending' | 'processing' | 'synced' | 'failed' | 'skipped';

export interface SheetSyncJobRecord {
  id: string;
  event_id: string;
  record_environment?: RecordEnvironment;
  target_worksheet?: string;
  participant_id: string | null;
  registration_code: string;
  operation_type: SheetSyncOperationType;
  sync_status: SheetSyncStatus;
  attempt_count: number;
  last_error: string | null;
  next_retry_at: string;
  created_at: string;
  completed_at: string | null;
}

export interface SheetSyncSummary {
  connected: boolean;
  gsheetEnabled: boolean;
  spreadsheetId: string | null;
  worksheetName: string;
  summaryWorksheet: string;
  lastSyncAt: string | null;
  syncedCount: number;
  pendingCount: number;
  failedCount: number;
  recentJobs: SheetSyncJobRecord[];
}

export interface AdminParticipantRow extends ParticipantRecord {
  pass_status?: PassStatus;
  checked_in_at?: string | null;
  badge_distributed_at?: string | null;
  coupon_distributed_at?: string | null;
  responses?: ParticipantResponseRecord[];
}
