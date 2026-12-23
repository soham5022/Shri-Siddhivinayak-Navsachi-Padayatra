import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Calendar,
  ExternalLink,
  FileText,
  Image,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Map,
  Megaphone,
  Menu,
  QrCode,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { SacredKalashCrest } from '../components/SacredMotifs';
import { AdminOverviewTab } from '../components/admin/AdminOverviewTab';
import { AdminParticipantsTab } from '../components/admin/AdminParticipantsTab';
import { AdminEditionsTab } from '../components/admin/AdminEditionsTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { AdminFormBuilderTab } from '../components/admin/AdminFormBuilderTab';
import { AdminRouteScheduleTab } from '../components/admin/AdminRouteScheduleTab';
import { AdminAnnouncementsGuidelinesTab } from '../components/admin/AdminAnnouncementsGuidelinesTab';
import { AdminMediaCommitteeTab } from '../components/admin/AdminMediaCommitteeTab';
import { AdminStaffAuditTab } from '../components/admin/AdminStaffAuditTab';
import { useAuth } from '../context/AuthContext';
import {
  fetchAllEvents,
  fetchAuditLogs,
  fetchEditionContent,
  fetchEventSettings,
  fetchParticipantsWithOperations,
  fetchStaffList,
} from '../services/adminService';
import type {
  AdminParticipantRow,
  AnnouncementRecord,
  AuditLogRecord,
  EventEdition,
  EventSettings,
  FaqRecord,
  GalleryItemRecord,
  GuidelineRecord,
  OrganizerRecord,
  RegistrationFieldConfig,
  RouteStopRecord,
  ScheduleItemRecord,
  StaffWithRole,
} from '../types/database';

type AdminTabId =
  | 'overview'
  | 'participants'
  | 'editions'
  | 'settings'
  | 'form'
  | 'route_schedule'
  | 'announcements'
  | 'media_committee'
  | 'guidelines_faqs'
  | 'staff'
  | 'audit';

const NAV_TABS: Array<{ id: AdminTabId; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview & Analytics', icon: LayoutDashboard },
  { id: 'participants', label: 'Participants & Export', icon: Users },
  { id: 'editions', label: 'Annual Editions', icon: Calendar },
  { id: 'settings', label: 'Event & Contact Info', icon: Settings },
  { id: 'form', label: 'Registration Fields', icon: ListChecks },
  { id: 'route_schedule', label: 'Route & Schedule', icon: Map },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'media_committee', label: 'Committee & Gallery', icon: Image },
  { id: 'guidelines_faqs', label: 'Guidelines & FAQs', icon: FileText },
  { id: 'staff', label: 'Volunteers & Staff', icon: ShieldCheck },
  { id: 'audit', label: 'Audit Logs', icon: Activity },
];

export const AdminDashboardPage: React.FC = () => {
  const { session, user, profile, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');

  const [events, setEvents] = useState<EventEdition[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [participants, setParticipants] = useState<AdminParticipantRow[]>([]);
  const [fields, setFields] = useState<RegistrationFieldConfig[]>([]);
  const [routeStops, setRouteStops] = useState<RouteStopRecord[]>([]);
  const [scheduleItems, setScheduleItems] = useState<ScheduleItemRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [gallery, setGallery] = useState<GalleryItemRecord[]>([]);
  const [organizers, setOrganizers] = useState<OrganizerRecord[]>([]);
  const [guidelines, setGuidelines] = useState<GuidelineRecord[]>([]);
  const [faqs, setFaqs] = useState<FaqRecord[]>([]);
  const [staff, setStaff] = useState<StaffWithRole[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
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
        stops,
        sched,
        notices,
        gal,
        orgs,
        guides,
        faqList,
        staffList,
        logs,
      ] = await Promise.all([
        fetchEventSettings(eventId),
        fetchParticipantsWithOperations(eventId),
        fetchEditionContent<RouteStopRecord>('route_stops', eventId),
        fetchEditionContent<ScheduleItemRecord>('event_schedule', eventId),
        fetchEditionContent<AnnouncementRecord>('announcements', eventId, 'published_at'),
        fetchEditionContent<GalleryItemRecord>('gallery', eventId),
        fetchEditionContent<OrganizerRecord>('organizers', eventId),
        fetchEditionContent<GuidelineRecord>('guidelines', eventId),
        fetchEditionContent<FaqRecord>('faqs', eventId),
        fetchStaffList(),
        fetchAuditLogs(eventId),
      ]);

      setSettings(evSettings);
      setParticipants(partOps.participants);
      setFields(partOps.fields);
      setRouteStops(stops);
      setScheduleItems(sched);
      setAnnouncements(notices);
      setGallery(gal);
      setOrganizers(orgs);
      setGuidelines(guides);
      setFaqs(faqList);
      setStaff(staffList);
      setAuditLogs(logs);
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

  const currentEvent = events.find((e) => e.id === selectedEventId) ?? null;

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
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Responsive Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#2A090F] text-[#FFF8ED] flex flex-col border-r border-[#C9A24D]/40 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 border-b border-[#C9A24D]/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <SacredKalashCrest className="h-8 w-8 shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#FFF8ED] leading-tight">Padayatra Admin</p>
              <p className="text-[11px] text-[#C9A24D]">Apna Foundation, Airoli</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-[#FFF8ED]"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Edition Selector in Sidebar */}
        <div className="p-3 border-b border-[#C9A24D]/25">
          <label htmlFor="admin-edition-select" className="block text-[10px] uppercase tracking-wider text-[#C9A24D] mb-1">
            Active Workspace Edition
          </label>
          <select
            id="admin-edition-select"
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="w-full bg-[#440710] border border-[#C9A24D]/50 text-xs text-[#FFF8ED] px-2.5 py-2"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.edition_year} {ev.is_current ? '• Current' : ev.is_archived ? '• Archived' : ''}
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
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#650E1B] text-[#FFF8ED] border-l-2 border-[#E87524]'
                    : 'text-[#FFF8ED]/75 hover:bg-[#3B1018] hover:text-[#FFF8ED]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0 text-[#E87524]" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#C9A24D]/30 space-y-2 text-xs">
          <Link
            to="/volunteer"
            className="flex items-center gap-2 px-3 py-2 bg-[#440710] text-[#C9A24D] hover:text-white"
          >
            <QrCode className="h-4 w-4" aria-hidden="true" />
            <span>Open Volunteer Scanner</span>
          </Link>
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 text-[#FFF8ED]/80 hover:text-white"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span>View Public Website</span>
          </Link>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white border-b border-stone-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 border border-stone-300 text-stone-700"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-bold text-base sm:text-lg text-[#650E1B]">
              {NAV_TABS.find((t) => t.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-stone-500">
              {profile?.full_name} ({profile?.email})
            </span>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {loadError && (
            <div className="mb-4 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
              {loadError}
            </div>
          )}
          {loading || !currentEvent || !settings ? (
            <div className="bg-white border border-stone-200 p-10 text-center text-sm text-stone-500">
              Loading edition workspace...
            </div>
          ) : activeTab === 'overview' ? (
            <AdminOverviewTab
              event={currentEvent}
              participants={participants}
              auditLogs={auditLogs}
            />
          ) : activeTab === 'participants' ? (
            <AdminParticipantsTab
              eventId={currentEvent.id}
              passPrefix={currentEvent.pass_code_prefix}
              participants={participants}
              fields={fields}
              onRefresh={refreshAll}
            />
          ) : activeTab === 'editions' ? (
            <AdminEditionsTab
              events={events}
              selectedEventId={currentEvent.id}
              onSelectEvent={setSelectedEventId}
              onRefreshEvents={refreshAll}
            />
          ) : activeTab === 'settings' ? (
            <AdminSettingsTab
              event={currentEvent}
              settings={settings}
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
          ) : activeTab === 'media_committee' ? (
            <AdminMediaCommitteeTab
              eventId={currentEvent.id}
              settings={settings}
              gallery={gallery}
              organizers={organizers}
              onRefresh={refreshAll}
            />
          ) : activeTab === 'staff' ? (
            <AdminStaffAuditTab
              mode="staff"
              accessToken={session?.access_token ?? ''}
              currentUserId={user?.id ?? ''}
              staff={staff}
              auditLogs={auditLogs}
              onRefresh={refreshAll}
            />
          ) : (
            <AdminStaffAuditTab
              mode="audit"
              accessToken={session?.access_token ?? ''}
              currentUserId={user?.id ?? ''}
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
