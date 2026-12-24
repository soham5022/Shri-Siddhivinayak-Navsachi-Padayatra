import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  FlaskConical,
  Globe,
  Lock,
  Play,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Ticket,
  Trash2,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { QrCameraScanner } from '../components/QrCameraScanner';
import { SacredKalashCrest } from '../components/SacredMotifs';
import { AdminTestingCentreTab } from '../components/admin/AdminTestingCentreTab';
import { useAuth } from '../context/AuthContext';
import { evaluateEventReadiness } from '../lib/readiness';
import { extractSpreadsheetId, formatTimestampIst } from '../lib/sheetSyncUtils';
import {
  fetchAllEvents,
  fetchEditionContent,
  fetchEventSettings,
  fetchParticipantsWithOperations,
  fetchSheetSyncSummary,
  fetchStaffList,
  invokeAdminSandboxClearTestData,
  invokeAdminSandboxSetMode,
  invokeGoogleSheetsSync,
} from '../services/adminService';
import { performVolunteerScanAction } from '../services/volunteerService';
import type {
  AdminParticipantRow,
  EventEdition,
  EventSettings,
  GuidelineRecord,
  RegistrationFieldConfig,
  RegistrationMode,
  RouteStopRecord,
  ScheduleItemRecord,
  SheetSyncSummary,
  StaffWithRole,
  VolunteerVerificationResult,
} from '../types/database';

type ConfirmModalState =
  | { type: 'TEST' }
  | { type: 'LIVE' }
  | { type: 'CLOSED' }
  | { type: 'CLEAR' }
  | null;

export const AdminRegistrationControlPage: React.FC = () => {
  const { session, profile } = useAuth();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'mr';

  const [events, setEvents] = useState<EventEdition[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [fields, setFields] = useState<RegistrationFieldConfig[]>([]);
  const [routeStops, setRouteStops] = useState<RouteStopRecord[]>([]);
  const [scheduleItems, setScheduleItems] = useState<ScheduleItemRecord[]>([]);
  const [guidelines, setGuidelines] = useState<GuidelineRecord[]>([]);
  const [staff, setStaff] = useState<StaffWithRole[]>([]);

  const [testParticipants, setTestParticipants] = useState<AdminParticipantRow[]>([]);
  const [testSheetSummary, setTestSheetSummary] = useState<SheetSyncSummary | null>(null);
  const [liveSheetSummary, setLiveSheetSummary] = useState<SheetSyncSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [confirmModal, setConfirmModal] = useState<ConfirmModalState>(null);
  const [clearConfirmInput, setClearConfirmInput] = useState('');

  // Test QR Scanner state
  const [scannerCameraActive, setScannerCameraActive] = useState(false);
  const [manualTestCode, setManualTestCode] = useState('');
  const [lastScannedQr, setLastScannedQr] = useState<string | null>(null);
  const [scanVerification, setScanVerification] = useState<VolunteerVerificationResult | null>(null);
  const [scanFeedback, setScanFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [scanBusy, setScanBusy] = useState(false);

  const loadWorkspace = useCallback(async () => {
    let handingOff = false;
    setLoading(true);
    try {
      const list = await fetchAllEvents();
      setEvents(list);
      const targetId =
        (selectedEventId && list.some((e) => e.id === selectedEventId) ? selectedEventId : undefined) ??
        (list.find((e) => e.is_current) ?? list[0])?.id ??
        '';
      if (targetId && targetId !== selectedEventId) {
        handingOff = true;
        setSelectedEventId(targetId);
        return;
      }
      if (!targetId) {
        return;
      }

      const [evSettings, testOps, stops, sched, guides, staffList] = await Promise.all([
        fetchEventSettings(targetId),
        fetchParticipantsWithOperations(targetId, 'test'),
        fetchEditionContent<RouteStopRecord>('route_stops', targetId),
        fetchEditionContent<ScheduleItemRecord>('event_schedule', targetId),
        fetchEditionContent<GuidelineRecord>('guidelines', targetId),
        fetchStaffList(),
      ]);

      setSettings(evSettings);
      setTestParticipants(testOps.participants);
      setFields(testOps.fields);
      setRouteStops(stops);
      setScheduleItems(sched);
      setGuidelines(guides);
      setStaff(staffList);

      if (evSettings) {
        const [testSync, liveSync] = await Promise.all([
          fetchSheetSyncSummary(targetId, evSettings, 'test').catch(() => null),
          fetchSheetSyncSummary(targetId, evSettings, 'live').catch(() => null),
        ]);
        setTestSheetSummary(testSync);
        setLiveSheetSummary(liveSync);
      }
    } finally {
      if (!handingOff) {
        setLoading(false);
      }
    }
  }, [selectedEventId]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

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

  const handleSetMode = async (mode: RegistrationMode) => {
    if (!currentEvent || !session?.access_token) return;
    setBusyAction(`mode:${mode}`);
    setFeedback(null);
    setConfirmModal(null);
    try {
      const res = await invokeAdminSandboxSetMode(
        {
          eventId: currentEvent.id,
          mode,
          confirmed: true,
          closedStatus: mode === 'CLOSED' ? 'closed' : undefined,
        },
        session.access_token
      );
      if (res.errorCode || !res.data?.ok) {
        setFeedback({
          type: 'err',
          text:
            res.errorCode === 'READINESS_INCOMPLETE'
              ? t('admin.common.readinessTriggerError')
              : `${res.errorCode ?? 'FAILED'}`,
        });
        return;
      }
      setFeedback({ type: 'ok', text: `Registration mode updated to ${mode}.` });
      await loadWorkspace();
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearTestData = async () => {
    if (!currentEvent || !session?.access_token) return;
    setBusyAction('clear_test');
    setFeedback(null);
    try {
      const res = await invokeAdminSandboxClearTestData(
        {
          eventId: currentEvent.id,
          confirmText: clearConfirmInput.trim(),
          clearGoogleTestSheet: true,
        },
        session.access_token
      );
      if (res.errorCode || !res.data?.ok) {
        setFeedback({ type: 'err', text: res.errorCode ?? 'Failed to clear test data.' });
        return;
      }
      setConfirmModal(null);
      setClearConfirmInput('');
      setScanVerification(null);
      const s = res.data.summary;
      setFeedback({
        type: 'ok',
        text: `Cleared ${s?.deleted_participants ?? 0} test participant(s), ${s?.deleted_passes ?? 0} pass(es), ${s?.deleted_attendance ?? 0} attendance row(s), ${s?.deleted_sync_jobs ?? 0} sync job(s).${res.data.sheetCleared ? ' TEST_Registrations sheet cleared.' : ''}`,
      });
      await loadWorkspace();
    } finally {
      setBusyAction(null);
    }
  };

  const handleTestVerify = async (payload: string, isManual = false) => {
    if (!currentEvent || !session?.access_token) return;
    setScanBusy(true);
    setScanFeedback(null);
    try {
      const res = await performVolunteerScanAction({
        action: 'verify',
        eventId: currentEvent.id,
        qrPayload: isManual ? undefined : payload,
        registrationCode: isManual ? payload : undefined,
        scanMode: 'test',
        accessToken: session.access_token,
      });

      if (res.errorCode || !res.data?.verification) {
        setScanVerification(null);
        setScanFeedback({
          type: 'err',
          text: t(`volunteer.errors.${res.errorCode}`, {
            defaultValue: res.errorCode ?? t('volunteer.errors.PASS_NOT_FOUND'),
          }),
        });
        return;
      }
      setLastScannedQr(isManual ? null : payload);
      setManualTestCode(res.data.verification.registrationCode);
      setScanVerification(res.data.verification);
      setScannerCameraActive(false);
    } finally {
      setScanBusy(false);
    }
  };

  const handleTestScanAction = async (
    action: 'checkin' | 'distribute_badge' | 'distribute_coupon'
  ) => {
    if (!currentEvent || !session?.access_token || !scanVerification) return;
    setScanBusy(true);
    setScanFeedback(null);
    try {
      const res = await performVolunteerScanAction({
        action,
        eventId: currentEvent.id,
        qrPayload: lastScannedQr ?? undefined,
        registrationCode: lastScannedQr ? undefined : scanVerification.registrationCode,
        scanMode: 'test',
        accessToken: session.access_token,
      });
      if (res.errorCode || !res.data?.verification) {
        setScanFeedback({
          type: 'err',
          text: t(`volunteer.errors.${res.errorCode}`, { defaultValue: res.errorCode ?? 'Action failed' }),
        });
        return;
      }
      setScanVerification(res.data.verification);
      setScanFeedback({
        type: 'ok',
        text:
          action === 'checkin'
            ? t('volunteer.checkInBtn')
            : action === 'distribute_badge'
            ? t('volunteer.badgeBtn')
            : t('volunteer.couponBtn'),
      });
      await loadWorkspace();
    } finally {
      setScanBusy(false);
    }
  };

  const handleSyncTestSheets = async (
    action: 'test_connection' | 'process_queue' | 'retry_failed' | 'reconcile'
  ) => {
    if (!currentEvent || !session?.access_token) return;
    setBusyAction(`sheets:${action}`);
    setFeedback(null);
    try {
      const res = await invokeGoogleSheetsSync(
        {
          action,
          eventId: currentEvent.id,
          recordEnvironment: 'test',
          spreadsheetId: extractSpreadsheetId(
            settings?.gsheet_test_spreadsheet_id || settings?.gsheet_spreadsheet_id
          ) || undefined,
          worksheetName: settings?.gsheet_test_worksheet_name || 'TEST_Registrations',
          summaryWorksheet: settings?.gsheet_test_summary_worksheet || 'TEST_Event Summary',
        },
        session.access_token
      );
      if (res.errorCode || !res.data) {
        setFeedback({ type: 'err', text: `${action}: ${res.errorCode ?? 'Error'}` });
        return;
      }
      const dataErr = (res.data as { errorCode?: string }).errorCode;
      if (dataErr) {
        setFeedback({ type: 'err', text: `${action}: ${dataErr}` });
        return;
      }
      setFeedback({
        type: 'ok',
        text:
          action === 'test_connection'
            ? `Connected to ${res.data.spreadsheetTitle ?? 'Spreadsheet'} (${settings?.gsheet_test_worksheet_name || 'TEST_Registrations'})`
            : `Processed ${res.data.processed ?? 0} (Synced: ${res.data.synced ?? 0}, Failed: ${res.data.failed ?? 0})`,
      });
      await loadWorkspace();
    } finally {
      setBusyAction(null);
    }
  };

  const activeMode = currentEvent?.registration_mode ?? 'CLOSED';

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#2A090F] text-[#FFF8ED] border-b border-[#C9A24D]/50 px-4 sm:px-6 py-3">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <SacredKalashCrest className="h-8 w-8 shrink-0" />
            <div>
              <h1 className="font-bold text-base sm:text-lg leading-tight">
                {t('admin.sandbox.controlTitle')}
              </h1>
              <p className="text-[11px] text-[#C9A24D]">
                {profile?.full_name} • {t('common.organizationName')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={t('admin.workspaceEdition')}
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="bg-[#440710] border border-[#C9A24D]/50 text-xs text-[#FFF8ED] px-2.5 py-1.5"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.edition_year} ({ev.registration_mode ?? 'CLOSED'})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void i18n.changeLanguage(lang === 'mr' ? 'en' : 'mr')}
              className="inline-flex items-center gap-1 border border-[#C9A24D]/50 bg-[#440710] px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-[#E87524]" aria-hidden="true" />
              <span>{lang === 'mr' ? 'EN' : 'मराठी'}</span>
            </button>

            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 border border-[#C9A24D] bg-[#650E1B] px-3 py-1.5 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('admin.sandbox.backToDashboard')}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
        {feedback && (
          <div
            role="alert"
            className={`p-3.5 text-sm flex items-center gap-2 border ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-red-50 border-red-300 text-red-900'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {loading || !currentEvent || !settings ? (
          <div className="bg-white border border-stone-200 p-10 text-center text-sm text-stone-500">
            {t('common.loading')}
          </div>
        ) : (
          <>
            {/* 1. Mode Status & Action Controls */}
            <section className="bg-white border border-stone-200 p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                    {t('admin.sandbox.currentMode')}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-extrabold border ${
                        activeMode === 'LIVE'
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                          : activeMode === 'TEST'
                          ? 'bg-amber-50 border-amber-400 text-amber-950'
                          : 'bg-stone-100 border-stone-400 text-stone-800'
                      }`}
                    >
                      {activeMode === 'LIVE' ? (
                        <Unlock className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      ) : activeMode === 'TEST' ? (
                        <FlaskConical className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-stone-600" aria-hidden="true" />
                      )}
                      <span>
                        {activeMode === 'LIVE'
                          ? t('admin.sandbox.modeLive')
                          : activeMode === 'TEST'
                          ? t('admin.sandbox.modeTest')
                          : t('admin.sandbox.modeClosed')}
                      </span>
                    </span>

                    <span className="text-xs text-stone-500">
                      {t('admin.sandbox.publicStatus')}:{' '}
                      <strong className="uppercase">{currentEvent.registration_status}</strong>
                    </span>
                  </div>
                </div>

                {!readiness?.canOpenRegistration && activeMode !== 'LIVE' && (
                  <span className="inline-flex items-center gap-1.5 border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs text-amber-950">
                    <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
                    <span>
                      LIVE blocked until Readiness checks pass ({readiness?.essentialCompletedCount}/
                      {readiness?.essentialTotalCount})
                    </span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={busyAction !== null || activeMode === 'TEST'}
                  onClick={() => setConfirmModal({ type: 'TEST' })}
                  className="inline-flex items-center gap-1.5 border border-amber-500 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
                >
                  <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('admin.sandbox.enableTestModeBtn')}</span>
                </button>

                <Link
                  to={`/admin/testing/registration?preview=1&event=${currentEvent.id}`}
                  className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('admin.sandbox.previewFormBtn')}</span>
                </Link>

                <Link
                  to={`/admin/testing/registration?event=${currentEvent.id}`}
                  className="inline-flex items-center gap-1.5 bg-[#650E1B] px-4 py-2 text-xs font-bold text-[#FFF8ED] hover:bg-[#440710]"
                >
                  <Play className="h-3.5 w-3.5 text-[#E87524]" aria-hidden="true" />
                  <span>{t('admin.sandbox.startTestRegBtn')}</span>
                </Link>

                <a
                  href="#test-participants-list"
                  className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {t('admin.sandbox.viewTestParticipantsBtn')} ({testParticipants.length})
                  </span>
                </a>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => setConfirmModal({ type: 'CLEAR' })}
                  className="inline-flex items-center gap-1.5 border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-900 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('admin.sandbox.clearTestDataBtn')}</span>
                </button>

                <div className="flex-1" />

                {activeMode !== 'LIVE' ? (
                  <button
                    type="button"
                    disabled={busyAction !== null || !readiness?.canOpenRegistration}
                    onClick={() => setConfirmModal({ type: 'LIVE' })}
                    className="inline-flex items-center gap-1.5 border border-emerald-700 bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-45 cursor-pointer"
                  >
                    <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('admin.sandbox.openLiveBtn')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => setConfirmModal({ type: 'CLOSED' })}
                    className="inline-flex items-center gap-1.5 border border-stone-700 bg-stone-800 px-4 py-2 text-xs font-bold text-white hover:bg-stone-900 disabled:opacity-50 cursor-pointer"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('admin.sandbox.closeLiveBtn')}</span>
                  </button>
                )}
              </div>
            </section>

            {/* 2. Test QR Scanner & Test Google Sheets Status Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Test QR Scanner */}
              <section className="lg:col-span-6 bg-white border border-stone-200 p-5 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#650E1B] flex items-center gap-2">
                    <QrCode className="h-5 w-5 text-[#E87524]" aria-hidden="true" />
                    <span>{t('admin.sandbox.testScannerTitle')}</span>
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {t('admin.sandbox.testScannerSubtitle')}
                  </p>
                </div>

                <QrCameraScanner
                  active={scannerCameraActive}
                  busy={scanBusy}
                  onToggleCamera={setScannerCameraActive}
                  onScan={(payload) => void handleTestVerify(payload, false)}
                />

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (manualTestCode.trim()) {
                      void handleTestVerify(manualTestCode.trim(), true);
                    }
                  }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Search
                      className="h-4 w-4 text-stone-400 absolute left-2.5 top-3"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={manualTestCode}
                      onChange={(e) => setManualTestCode(e.target.value)}
                      placeholder="TEST-SSNP-2027-00001"
                      className="w-full min-h-[40px] border border-stone-300 pl-8 pr-3 text-xs font-mono uppercase"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={scanBusy || !manualTestCode.trim()}
                    className="bg-[#650E1B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#440710] disabled:opacity-50 cursor-pointer"
                  >
                    {t('volunteer.verifyBtn')}
                  </button>
                </form>

                {scanFeedback && (
                  <div
                    role="alert"
                    className={`p-3 text-xs border ${
                      scanFeedback.type === 'ok'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-red-50 border-red-300 text-red-900'
                    }`}
                  >
                    {scanFeedback.text}
                  </div>
                )}

                {scanVerification && (
                  <div className="border border-amber-300 bg-amber-50/70 p-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm text-[#650E1B]">
                          {scanVerification.fullName}
                        </p>
                        <p className="font-mono text-stone-700">
                          {scanVerification.registrationCode} •{' '}
                          <span className="uppercase font-bold text-amber-800">
                            {scanVerification.recordEnvironment ?? 'test'}
                          </span>
                        </p>
                      </div>
                      <span className="px-2 py-0.5 bg-white border border-stone-300 font-semibold">
                        {scanVerification.checkedIn ? 'Checked In' : 'Not Checked In'}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={scanBusy}
                        onClick={() => void handleTestScanAction('checkin')}
                        className="inline-flex items-center gap-1 bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {scanVerification.checkedIn
                            ? 'Test Duplicate Check-In Block'
                            : t('volunteer.checkInBtn')}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={scanBusy || scanVerification.badgeDistributed}
                        onClick={() => void handleTestScanAction('distribute_badge')}
                        className="inline-flex items-center gap-1 border border-stone-400 bg-white px-3 py-1.5 font-semibold text-stone-800 disabled:opacity-50 cursor-pointer"
                      >
                        <Award className="h-3.5 w-3.5 text-[#E87524]" aria-hidden="true" />
                        <span>{t('volunteer.badgeBtn')}</span>
                      </button>

                      <button
                        type="button"
                        disabled={scanBusy || scanVerification.couponDistributed}
                        onClick={() => void handleTestScanAction('distribute_coupon')}
                        className="inline-flex items-center gap-1 border border-stone-400 bg-white px-3 py-1.5 font-semibold text-stone-800 disabled:opacity-50 cursor-pointer"
                      >
                        <Ticket className="h-3.5 w-3.5 text-[#E87524]" aria-hidden="true" />
                        <span>{t('volunteer.couponBtn')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Google Sheets Sandbox + Production Isolation Status */}
              <section className="lg:col-span-6 bg-white border border-stone-200 p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#650E1B] flex items-center gap-2">
                      <FileSpreadsheet className="h-5 w-5 text-[#E87524]" aria-hidden="true" />
                      <span>Google Sheets Sandbox Status ({settings.gsheet_test_worksheet_name || 'TEST_Registrations'})</span>
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Strictly writes test rows only to TEST_Registrations — never touches official Registrations.
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold border ${
                      testSheetSummary?.connected
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-amber-50 border-amber-300 text-amber-800'
                    }`}
                  >
                    {testSheetSummary?.connected
                      ? t('admin.googleSheets.connected')
                      : t('admin.googleSheets.disconnected')}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="border border-stone-200 p-3">
                    <p className="text-[11px] text-stone-500">Test Synced</p>
                    <p className="text-xl font-bold text-emerald-700">
                      {testSheetSummary?.syncedCount ?? 0}
                    </p>
                  </div>
                  <div className="border border-stone-200 p-3">
                    <p className="text-[11px] text-stone-500">Test Pending</p>
                    <p className="text-xl font-bold text-amber-700">
                      {testSheetSummary?.pendingCount ?? 0}
                    </p>
                  </div>
                  <div className="border border-stone-200 p-3">
                    <p className="text-[11px] text-stone-500">Test Failed</p>
                    <p className="text-xl font-bold text-red-700">
                      {testSheetSummary?.failedCount ?? 0}
                    </p>
                  </div>
                </div>

                <div className="border border-stone-200 bg-stone-50 p-3 text-xs text-stone-600 space-y-1">
                  <p>
                    Official LIVE Sheet Sync ({liveSheetSummary?.worksheetName ?? 'Registrations'}):{' '}
                    <strong>{liveSheetSummary?.syncedCount ?? 0} synced</strong> •{' '}
                    <strong>{liveSheetSummary?.pendingCount ?? 0} pending</strong>
                  </p>
                  <p>
                    Target Test Worksheet:{' '}
                    <span className="font-mono font-semibold text-[#650E1B]">
                      {settings.gsheet_test_worksheet_name || 'TEST_Registrations'}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleSyncTestSheets('test_connection')}
                    className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-stone-50 cursor-pointer"
                  >
                    <span>Test Connection</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleSyncTestSheets('process_queue')}
                    className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-stone-50 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                    <span>{t('admin.googleSheets.syncNowBtn')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null || (testSheetSummary?.failedCount ?? 0) === 0}
                    onClick={() => void handleSyncTestSheets('retry_failed')}
                    className="inline-flex items-center gap-1.5 border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 disabled:opacity-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('admin.googleSheets.retryBtn')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleSyncTestSheets('reconcile')}
                    className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-stone-50 cursor-pointer"
                  >
                    <span>Reconcile Test Sheet</span>
                  </button>
                </div>

                {(testSheetSummary?.recentJobs?.length ?? 0) > 0 && (
                  <div className="max-h-40 overflow-auto border border-stone-200 text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-stone-50 border-b border-stone-200 text-stone-500">
                        <tr>
                          <th className="p-2">ID</th>
                          <th className="p-2">Tab</th>
                          <th className="p-2">Status</th>
                          <th className="p-2">Error</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {(testSheetSummary?.recentJobs ?? []).slice(0, 8).map((j) => (
                          <tr key={j.id}>
                            <td className="p-2 font-mono">{j.registration_code}</td>
                            <td className="p-2 font-mono">{j.target_worksheet ?? 'TEST_Registrations'}</td>
                            <td className="p-2 font-semibold">{j.sync_status}</td>
                            <td className="p-2 text-stone-500">{j.last_error ?? '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>

            {/* 3. Sandbox Test Participants List (Isolated from Official Stats) */}
            <section
              id="test-participants-list"
              className="bg-white border border-stone-200 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#650E1B]">
                    {t('admin.sandbox.testParticipantsTitle')} ({testParticipants.length})
                  </h2>
                </div>
                <Link
                  to={`/admin/testing/registration?event=${currentEvent.id}`}
                  className="text-xs font-semibold text-[#650E1B] underline"
                >
                  + {t('admin.sandbox.startTestRegBtn')}
                </Link>
              </div>

              {testParticipants.length === 0 ? (
                <p className="text-xs text-stone-500">{t('admin.sandbox.noTestParticipants')}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-stone-200 text-stone-500">
                        <th className="py-2 pr-3">Registration ID</th>
                        <th className="py-2 pr-3">Name</th>
                        <th className="py-2 pr-3">Mobile</th>
                        <th className="py-2 pr-3">Check-In</th>
                        <th className="py-2 pr-3">Badge / Coupon</th>
                        <th className="py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {testParticipants.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2 pr-3 font-mono font-bold text-amber-900">
                            {p.registration_code}
                          </td>
                          <td className="py-2 pr-3 font-medium">{p.full_name}</td>
                          <td className="py-2 pr-3 font-mono">{p.mobile_number}</td>
                          <td className="py-2 pr-3">
                            {p.checked_in_at
                              ? `Checked In (${formatTimestampIst(p.checked_in_at)})`
                              : 'Pending'}
                          </td>
                          <td className="py-2 pr-3">
                            {p.badge_distributed_at ? 'Badge ✓' : 'Badge —'} /{' '}
                            {p.coupon_distributed_at ? 'Coupon ✓' : 'Coupon —'}
                          </td>
                          <td className="py-2">
                            <button
                              type="button"
                              onClick={() => void handleTestVerify(p.registration_code, true)}
                              className="text-xs font-semibold text-[#650E1B] underline cursor-pointer"
                            >
                              Verify in Scanner
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* 4. End-to-End Testing Centre */}
            <AdminTestingCentreTab
              event={currentEvent}
              settings={settings}
              fields={fields}
              testParticipants={testParticipants}
              testSheetSummary={testSheetSummary}
              accessToken={session?.access_token ?? ''}
              onRefresh={loadWorkspace}
            />
          </>
        )}
      </main>

      {/* Confirmation Dialogs for Sensitive Mode Changes & Test Cleanup */}
      {confirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="w-full max-w-md border-2 border-[#C9A24D] bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-bold text-[#650E1B] flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-[#E87524] shrink-0" aria-hidden="true" />
                <span>
                  {confirmModal.type === 'LIVE'
                    ? t('admin.sandbox.confirmLiveTitle')
                    : confirmModal.type === 'CLOSED'
                    ? t('admin.sandbox.confirmCloseTitle')
                    : confirmModal.type === 'CLEAR'
                    ? t('admin.sandbox.confirmClearTitle')
                    : t('admin.sandbox.enableTestModeBtn')}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setConfirmModal(null);
                  setClearConfirmInput('');
                }}
                aria-label="Close"
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-stone-700">
              {confirmModal.type === 'LIVE'
                ? t('admin.sandbox.confirmLiveBody')
                : confirmModal.type === 'CLOSED'
                ? t('admin.sandbox.confirmCloseBody')
                : confirmModal.type === 'CLEAR'
                ? t('admin.sandbox.confirmClearBody')
                : t('admin.sandbox.controlSubtitle')}
            </p>

            {confirmModal.type === 'CLEAR' && (
              <div>
                <label
                  htmlFor="confirm-clear-test-input"
                  className="block text-xs font-bold text-red-900 mb-1"
                >
                  {t('admin.sandbox.clearConfirmInputLabel')}
                </label>
                <input
                  id="confirm-clear-test-input"
                  type="text"
                  value={clearConfirmInput}
                  onChange={(e) => setClearConfirmInput(e.target.value)}
                  placeholder="CLEAR TEST DATA"
                  className="w-full min-h-[40px] border border-red-300 px-3 text-sm font-mono"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmModal(null);
                  setClearConfirmInput('');
                }}
                className="border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700 cursor-pointer"
              >
                {t('admin.common.cancel')}
              </button>

              {confirmModal.type === 'CLEAR' ? (
                <button
                  type="button"
                  disabled={clearConfirmInput.trim() !== 'CLEAR TEST DATA' || busyAction !== null}
                  onClick={() => void handleClearTestData()}
                  className="bg-red-700 px-4 py-2 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-45 cursor-pointer"
                >
                  {t('admin.sandbox.clearExecuteBtn')}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleSetMode(confirmModal.type)}
                  className="bg-[#650E1B] px-4 py-2 text-xs font-bold text-white hover:bg-[#440710] cursor-pointer"
                >
                  Confirm {confirmModal.type}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
