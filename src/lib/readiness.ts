import type {
  EventEdition,
  EventSettings,
  GuidelineRecord,
  RegistrationFieldConfig,
  RouteStopRecord,
  ScheduleItemRecord,
  StaffWithRole,
} from '../types/database';

export type ReadinessCheckKey =
  | 'eventDate'
  | 'officialRoute'
  | 'organizerBranding'
  | 'registrationForm'
  | 'programmeSchedule'
  | 'contactInfo'
  | 'guidelines'
  | 'privacyNotice'
  | 'volunteerAccounts'
  | 'registrationTesting'
  | 'qrVerificationTesting';

export interface ReadinessItem {
  key: ReadinessCheckKey;
  essential: boolean;
  completed: boolean;
  targetTab:
    | 'settings'
    | 'route_schedule'
    | 'form'
    | 'guidelines_faqs'
    | 'staff'
    | 'readiness';
}

export interface ReadinessSummary {
  items: ReadinessItem[];
  essentialCompletedCount: number;
  essentialTotalCount: number;
  totalCompletedCount: number;
  totalCount: number;
  canOpenRegistration: boolean;
  missingEssentialKeys: ReadinessCheckKey[];
}

export function evaluateEventReadiness(params: {
  event: EventEdition;
  settings: EventSettings;
  routeStops: RouteStopRecord[];
  scheduleItems: ScheduleItemRecord[];
  fields: RegistrationFieldConfig[];
  guidelines: GuidelineRecord[];
  staff: StaffWithRole[];
}): ReadinessSummary {
  const { event, settings, routeStops, scheduleItems, fields, guidelines, staff } = params;

  const hasConfirmedDate = Boolean(event.date_confirmed && event.event_date);
  const hasStartStop = routeStops.some((s) => s.stop_role === 'start' && s.is_published);
  const hasDestStop = routeStops.some((s) => s.stop_role === 'destination' && s.is_published);
  const hasOfficialRoute = Boolean(settings.route_confirmed && hasStartStop && hasDestStop);
  const hasOrganizerBranding = Boolean(
    settings.organizer_name_mr?.trim() && settings.organizer_name_en?.trim()
  );
  const hasFullName = fields.some(
    (f) => f.field_key === 'full_name' && f.is_enabled && f.is_required
  );
  const hasMobile = fields.some(
    (f) => f.field_key === 'mobile_number' && f.is_enabled && f.is_required
  );
  const hasRegistrationForm = hasFullName && hasMobile;
  const hasSchedule = Boolean(
    settings.schedule_confirmed && scheduleItems.some((s) => s.is_published)
  );
  const hasContactInfo = Boolean(
    settings.contact_location_mr?.trim() &&
      settings.contact_location_en?.trim() &&
      (settings.contact_phone?.trim() || settings.contact_email?.trim())
  );
  const hasGuidelines = guidelines.some((g) => g.is_published);
  const hasPrivacyNotice = Boolean(
    settings.privacy_notice_mr?.trim() && settings.privacy_notice_en?.trim()
  );
  const hasVolunteers = staff.some((s) => s.is_active && s.role === 'volunteer');
  const hasRegistrationTesting = Boolean(settings.registration_tested_at);
  const hasQrTesting = Boolean(settings.qr_verification_tested_at);

  const items: ReadinessItem[] = [
    { key: 'eventDate', essential: true, completed: hasConfirmedDate, targetTab: 'settings' },
    { key: 'officialRoute', essential: true, completed: hasOfficialRoute, targetTab: 'route_schedule' },
    { key: 'organizerBranding', essential: true, completed: hasOrganizerBranding, targetTab: 'settings' },
    { key: 'registrationForm', essential: true, completed: hasRegistrationForm, targetTab: 'form' },
    { key: 'contactInfo', essential: true, completed: hasContactInfo, targetTab: 'settings' },
    { key: 'privacyNotice', essential: true, completed: hasPrivacyNotice, targetTab: 'settings' },
    { key: 'programmeSchedule', essential: false, completed: hasSchedule, targetTab: 'route_schedule' },
    { key: 'guidelines', essential: false, completed: hasGuidelines, targetTab: 'guidelines_faqs' },
    { key: 'volunteerAccounts', essential: false, completed: hasVolunteers, targetTab: 'staff' },
    { key: 'registrationTesting', essential: false, completed: hasRegistrationTesting, targetTab: 'readiness' },
    { key: 'qrVerificationTesting', essential: false, completed: hasQrTesting, targetTab: 'readiness' },
  ];

  const essentialItems = items.filter((i) => i.essential);
  const missingEssentialKeys = essentialItems.filter((i) => !i.completed).map((i) => i.key);
  const canOpenRegistration =
    event.is_published && !event.is_archived && missingEssentialKeys.length === 0;

  return {
    items,
    essentialCompletedCount: essentialItems.filter((i) => i.completed).length,
    essentialTotalCount: essentialItems.length,
    totalCompletedCount: items.filter((i) => i.completed).length,
    totalCount: items.length,
    canOpenRegistration,
    missingEssentialKeys,
  };
}
