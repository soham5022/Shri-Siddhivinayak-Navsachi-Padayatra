import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Calendar,
  ClipboardCheck,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Globe,
  Image,
  Images,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Map,
  Megaphone,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { SacredKalashCrest } from '../components/SacredMotifs';
import { AdminOverviewTab } from '../components/admin/AdminOverviewTab';
import { AdminReadinessTab } from '../components/admin/AdminReadinessTab';
import { AdminParticipantsTab } from '../components/admin/AdminParticipantsTab';
import { AdminEditionsTab } from '../components/admin/AdminEditionsTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { AdminGoogleSheetsTab } from '../components/admin/AdminGoogleSheetsTab';
import { AdminTestingCentreTab } from '../components/admin/AdminTestingCentreTab';
import { AdminFormBuilderTab } from '../components/admin/AdminFormBuilderTab';
import { AdminRouteScheduleTab } from '../components/admin/AdminRouteScheduleTab';
import { AdminAnnouncementsGuidelinesTab } from '../components/admin/AdminAnnouncementsGuidelinesTab';
import { AdminGalleryTab } from '../components/admin/AdminGalleryTab';
import { AdminMediaCommitteeTab } from '../components/admin/AdminMediaCommitteeTab';
import { AdminStaffAuditTab } from '../components/admin/AdminStaffAuditTab';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { evaluateEventReadiness } from '../lib/readiness';
import {
  fetchAllEvents,
  fetchAuditLogs,
  fetchEditionContent,
  fetchEventSettings,
  fetchGalleryAlbums,
  fetchParticipantsWithOperations,
  fetchSheetSyncSummary,
  fetchStaffList,
} from '../services/adminService';
import type {
  AdminParticipantRow,
  AnnouncementRecord,
  AuditLogRecord,
  EventEdition,
  EventSettings,
  FaqRecord,
  GalleryAlbumRecord,
  GalleryItemRecord,
  GuidelineRecord,
  OrganizerRecord,
  RegistrationFieldConfig,
  RouteStopRecord,
  ScheduleItemRecord,
  SheetSyncSummary,
  StaffWithRole,
} from '../types/database';

type AdminTabId =
  | 'overview'
  | 'readiness'
  | 'participants'
  | 'editions'
  | 'settings'
  | 'sheets'
  | 'testing_centre'
  | 'form'
  | 'route_schedule'
  | 'announcements'
  | 'gallery'
  | 'media_committee'
  | 'guidelines_faqs'
  | 'staff'
  | 'audit';

const NAV_TABS: Array<{ id: AdminTabId; icon: React.FC<{ className?: string }> }> = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'readiness', icon: ClipboardCheck },
  { id: 'participants', icon: Users },
  { id: 'editions', icon: Calendar },
  { id: 'settings', icon: Settings },
  { id: 'sheets', icon: FileSpreadsheet },
  { id: 'testing_centre', icon: FlaskConical },
  { id: 'form', icon: ListChecks },
  { id: 'route_schedule', icon: Map },
  { id: 'announcements', icon: Megaphone },
  { id: 'gallery', icon: Images },
  { id: 'media_committee', icon: Image },
  { id: 'guidelines_faqs', icon: FileText },
  { id: 'staff', icon: ShieldCheck },
  { id: 'audit', icon: Activity },
];

export const AdminDashboardPage: React.FC = () => {
  const { session, user, profile, role, isSuperAdmin, sessionExpired, signOut } = useAuth();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'mr';
  const setLang = (next: 'mr' | 'en') => {
    void i18n.changeLanguage(next);
  };
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [events, setEvents] = useState<EventEdition[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [participants, setParticipants] = useState<AdminParticipantRow[]>([]);
  const [testParticipants, setTestParticipants] = useState<AdminParticipantRow[]>([]);
  const [fields, setFields] = useState<RegistrationFieldConfig[]>([]);
  const [routeStops, setRouteStops] = useState<RouteStopRecord[]>([]);
  const [scheduleItems, setScheduleItems] = useState<ScheduleItemRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [galleryAlbums, setGalleryAlbums] = useState<GalleryAlbumRecord[]>([]);
  const [gallery, setGallery] = useState<GalleryItemRecord[]>([]);
  const [organizers, setOrganizers] = useState<OrganizerRecord[]>([]);
  const [guidelines, setGuidelines] = useState<GuidelineRecord[]>([]);
  const [faqs, setFaqs] = useState<FaqRecord[]>([]);
  const [staff, setStaff] = useState<StaffWithRole[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [sheetSyncSummary, setSheetSyncSummary] = useState<SheetSyncSummary | null>(null);
  const [testSheetSyncSummary, setTestSheetSyncSummary] = useState<SheetSyncSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoadError(null);
    const list = await fetchAllEvents();
    setEvents(list);
    setSelectedEventId((prev) => {
      if (prev && list.some((e) => e.id === prev)) return prev;
      return (list.find((e) => e.is_current) ?? list[0])?.id ?? '';
    });
  }, []);

  const loadEditionWorkspace = useCallback(async (eventId: string) => {
    if (!eventId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [
        evSettings,
        partOps,
        testPartOps,
        stops,
        sched,
        notices,
        albums,
        gal,
        orgs,
        guides,
        faqList,
        staffList,
        logs,
      ] = await Promise.all([
        fetchEventSettings(eventId),
        fetchParticipantsWithOperations(eventId, 'live'),
        fetchParticipantsWithOperations(eventId, 'test'),
        fetchEditionContent<RouteStopRecord>('route_stops', eventId),
        fetchEditionContent<ScheduleItemRecord>('event_schedule', eventId),
        fetchEditionContent<AnnouncementRecord>('announcements', eventId, 'published_at'),
        fetchGalleryAlbums(eventId),
        fetchEditionContent<GalleryItemRecord>('gallery', eventId),
        fetchEditionContent<OrganizerRecord>('organizers', eventId),
        fetchEditionContent<GuidelineRecord>('guidelines', eventId),
        fetchEditionContent<FaqRecord>('faqs', eventId),
        fetchStaffList(),
        fetchAuditLogs(eventId),
      ]);

      setSettings(evSettings);
      setParticipants(partOps.participants);
      setTestParticipants(testPartOps.participants);
      setFields(partOps.fields);
      setRouteStops(stops);
      setScheduleItems(sched);
      setAnnouncements(notices);
      setGalleryAlbums(albums);
      setGallery(gal);
      setOrganizers(orgs);
      setGuidelines(guides);
      setFaqs(faqList);
      setStaff(staffList);
      setAuditLogs(logs);
      const [syncSummary, testSyncSummary] = evSettings
        ? await Promise.all([
            fetchSheetSyncSummary(eventId, evSettings, 'live').catch(() => null),
            fetchSheetSyncSummary(eventId, evSettings, 'test').catch(() => null),
          ])
        : [null, null];
      setSheetSyncSummary(syncSummary);
      setTestSheetSyncSummary(testSyncSummary);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load edition workspace');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents().catch((err) => {
      setLoadError(err instanceof Error ? err.message : 'Failed to load editions');
      setLoading(false);
    });
  }, [loadEvents]);

  useEffect(() => {
    if (selectedEventId) {
      void loadEditionWorkspace(selectedEventId);
    }
  }, [loadEditionWorkspace, selectedEventId]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const currentEvent = events.find((e) => e.id === selectedEventId) ?? null;

  const readiness = useMemo(() => {
    if (!currentEvent || !settings) return null;
    return evaluateEventReadiness({
      event: currentEvent,
      settings,
      routeStops,
      scheduleItems,
      fields,
      guidelines,
      staff,
    });
  }, [currentEvent, fields, guidelines, routeStops, scheduleItems, settings, staff]);

  const refreshAll = async () => {
    await loadEvents();
    if (selectedEventId) {
      await loadEditionWorkspace(selectedEventId);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-black/45 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Responsive Sidebar */}
      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#2A090F] text-[#FFF8ED] flex flex-col border-r border-[#C9A24D]/40 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 border-b border-[#C9A24D]/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <SacredKalashCrest className="h-8 w-8 shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#FFF8ED] leading-tight">
                {t('admin.brandTitle')}
              </p>
              <p className="text-[11px] text-[#C9A24D]">
                {lang === 'mr' ? 'अपना फाउंडेशन, ऐरोली' : 'Apna Foundation, Airoli'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-[#FFF8ED]"
            aria-label={t('admin.closeSidebar')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Edition Selector in Sidebar */}
        <div className="p-3 border-b border-[#C9A24D]/25">
          <label
            htmlFor="admin-edition-select"
            className="block text-[10px] uppercase tracking-wider text-[#C9A24D] mb-1"
          >
            {t('admin.workspaceEdition')}
          </label>
          <select
            id="admin-edition-select"
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="w-full bg-[#440710] border border-[#C9A24D]/50 text-xs text-[#FFF8ED] px-2.5 py-2"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.edition_year}{' '}
                {ev.is_current
                  ? `• ${t('admin.currentTag')}`
                  : ev.is_archived
                  ? `• ${t('admin.archivedTag')}`
                  : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-medium text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#650E1B] text-[#FFF8ED] border-l-2 border-[#E87524]'
                    : 'text-[#FFF8ED]/80 hover:bg-[#3B1018] hover:text-[#FFF8ED]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0 text-[#E87524]" aria-hidden="true" />
                  <span className="truncate">{t(`admin.tabs.${tab.id}`)}</span>
                </span>
                {tab.id === 'readiness' && readiness && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 shrink-0 ${
                      readiness.canOpenRegistration
                        ? 'bg-emerald-700/80 text-white'
                        : 'bg-amber-600/80 text-white'
                    }`}
                  >
                    {readiness.essentialCompletedCount}/{readiness.essentialTotalCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#C9A24D]/30 space-y-2 text-xs">
          <Link
            to="/admin/settings/registration"
            className="flex items-center gap-2 px-3 py-2 bg-[#650E1B] border border-[#E87524]/40 text-[#FFF8ED] hover:bg-[#440710]"
          >
            <FlaskConical className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
            <span>{t('admin.sandbox.controlLink')}</span>
          </Link>
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 text-[#FFF8ED]/80 hover:text-white"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span>{t('admin.viewPublicSite')}</span>
          </Link>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 bg-white border-b border-stone-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 border border-stone-300 text-stone-700"
              aria-label={t('admin.openSidebar')}
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-bold text-base sm:text-lg text-[#650E1B]">
              {t(`admin.tabs.${activeTab}`)}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {role && (
              <span className="hidden md:inline-flex items-center px-2 py-0.5 text-[11px] font-semibold bg-[#FFF8ED] border border-[#C9A24D] text-[#650E1B]">
                {t(`roles.${role}`)}
              </span>
            )}
            <span className="hidden sm:inline text-xs text-stone-500">
              {profile?.full_name} ({profile?.email})
            </span>

            <button
              type="button"
              onClick={() => setLang(lang === 'mr' ? 'en' : 'mr')}
              aria-label={t('common.switchLanguage')}
              className="inline-flex items-center gap-1.5 border border-stone-300 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-[#650E1B]" aria-hidden="true" />
              <span>{lang === 'mr' ? 'EN' : 'मराठी'}</span>
            </button>

            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('auth.signOut')}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {!isOnline && (
            <div
              role="alert"
              className="mb-4 flex items-center gap-2 border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('common.offlineBanner')}</span>
            </div>
          )}
          {sessionExpired && (
            <div
              role="alert"
              className="mb-4 flex flex-wrap items-center justify-between gap-2 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              <span>{t('auth.sessionExpired')}</span>
              <Link to="/login" className="underline font-semibold">
                {t('auth.signInBtn')}
              </Link>
            </div>
          )}
          {loadError && (
            <div role="alert" className="mb-4 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
              {loadError}
            </div>
          )}
          {loading || !currentEvent || !settings || !readiness ? (
            <div className="bg-white border border-stone-200 p-10 text-center text-sm text-stone-500">
              {t('admin.loadingWorkspace')}
            </div>
          ) : activeTab === 'overview' ? (
            <AdminOverviewTab
              event={currentEvent}
              participants={participants}
              auditLogs={auditLogs}
              sheetSyncSummary={sheetSyncSummary}
              onOpenSheetsSettings={() => setActiveTab('sheets')}
            />
          ) : activeTab === 'readiness' ? (
            <AdminReadinessTab
              event={currentEvent}
              settings={settings}
              readiness={readiness}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onRefresh={refreshAll}
            />
          ) : activeTab === 'participants' ? (
            <AdminParticipantsTab
              eventId={currentEvent.id}
              passPrefix={currentEvent.pass_code_prefix}
              eventTitle={lang === 'mr' ? currentEvent.title_mr : currentEvent.title_en}
              organizerName={lang === 'mr' ? settings.organizer_name_mr : settings.organizer_name_en}
              editionLabel={lang === 'mr' ? currentEvent.edition_label_mr : currentEvent.edition_label_en}
              participants={participants}
              fields={fields}
              onRefresh={refreshAll}
            />
          ) : activeTab === 'editions' ? (
            <AdminEditionsTab
              events={events}
              selectedEventId={currentEvent.id}
              isSuperAdmin={isSuperAdmin}
              canOpenSelected={readiness.canOpenRegistration}
              onSelectEvent={setSelectedEventId}
              onRefreshEvents={refreshAll}
            />
          ) : activeTab === 'settings' ? (
            <AdminSettingsTab
              event={currentEvent}
              settings={settings}
              canOpenRegistration={readiness.canOpenRegistration}
              onRefresh={refreshAll}
            />
          ) : activeTab === 'sheets' ? (
            <AdminGoogleSheetsTab
              eventId={currentEvent.id}
              settings={settings}
              summary={sheetSyncSummary}
              accessToken={session?.access_token ?? ''}
              onRefresh={refreshAll}
            />
          ) : activeTab === 'testing_centre' ? (
            <AdminTestingCentreTab
              event={currentEvent}
              settings={settings}
              fields={fields}
              testParticipants={testParticipants}
              testSheetSummary={testSheetSyncSummary}
              accessToken={session?.access_token ?? ''}
              onRefresh={refreshAll}
            />
          ) : activeTab === 'form' ? (
            <AdminFormBuilderTab
              eventId={currentEvent.id}
              fields={fields}
              onRefresh={refreshAll}
            />
          ) : activeTab === 'route_schedule' ? (
            <AdminRouteScheduleTab
              eventId={currentEvent.id}
              settings={settings}
              routeStops={routeStops}
              scheduleItems={scheduleItems}
              onRefresh={refreshAll}
            />
          ) : activeTab === 'announcements' ? (
            <AdminAnnouncementsGuidelinesTab
              mode="announcements"
              eventId={currentEvent.id}
              announcements={announcements}
              guidelines={guidelines}
              faqs={faqs}
              onRefresh={refreshAll}
            />
          ) : activeTab === 'guidelines_faqs' ? (
            <AdminAnnouncementsGuidelinesTab
              mode="guidelines_faqs"
              eventId={currentEvent.id}
              announcements={announcements}
              guidelines={guidelines}
              faqs={faqs}
              onRefresh={refreshAll}
            />
          ) : activeTab === 'gallery' ? (
            <AdminGalleryTab
              eventId={currentEvent.id}
              editionYear={currentEvent.edition_year}
              albums={galleryAlbums}
              gallery={gallery}
              onRefresh={refreshAll}
            />
          ) : activeTab === 'media_committee' ? (
            <AdminMediaCommitteeTab
              eventId={currentEvent.id}
              settings={settings}
              gallery={gallery}
              organizers={organizers}
              onOpenGalleryTab={() => setActiveTab('gallery')}
              onRefresh={refreshAll}
            />
          ) : activeTab === 'staff' ? (
            <AdminStaffAuditTab
              mode="staff"
              accessToken={session?.access_token ?? ''}
              currentUserId={user?.id ?? ''}
              isSuperAdmin={isSuperAdmin}
              staff={staff}
              auditLogs={auditLogs}
              onRefresh={refreshAll}
            />
          ) : (
            <AdminStaffAuditTab
              mode="audit"
              accessToken={session?.access_token ?? ''}
              currentUserId={user?.id ?? ''}
              isSuperAdmin={isSuperAdmin}
              staff={staff}
              auditLogs={auditLogs}
              onRefresh={refreshAll}
            />
          )}
        </main>
      </div>
    </div>
  );
};
