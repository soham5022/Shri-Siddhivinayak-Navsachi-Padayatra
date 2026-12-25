import React, { useMemo, useState } from 'react';
import {
  Award,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Search,
  ShieldBan,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  exportBadgeDistributionPdf,
  filterAlphabeticalBadgeParticipants,
  type AlphabetFilterValue,
} from '../../lib/badgeListPdf';
import { exportParticipantsCsv, exportParticipantsExcel } from '../../lib/exportUtils';
import {
  toggleBadgeDistribution,
  updateDigitalPassStatus,
  updateParticipantStatus,
} from '../../services/adminService';
import type {
  AdminParticipantRow,
  ParticipantStatus,
  RegistrationFieldConfig,
} from '../../types/database';

interface AdminParticipantsTabProps {
  eventId: string;
  passPrefix: string;
  eventTitle?: string;
  organizerName?: string;
  editionLabel?: string;
  participants: AdminParticipantRow[];
  fields: RegistrationFieldConfig[];
  onRefresh: () => Promise<void>;
}

const ALPHABET_RANGES: Array<{ value: AlphabetFilterValue; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'A-G', label: 'A–G' },
  { value: 'H-M', label: 'H–M' },
  { value: 'N-S', label: 'N–S' },
  { value: 'T-Z', label: 'T–Z' },
  { value: 'OTHER', label: 'अ–ज्ञ' },
];

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const AdminParticipantsTab: React.FC<AdminParticipantsTabProps> = ({
  eventId,
  passPrefix,
  eventTitle,
  organizerName,
  editionLabel,
  participants,
  fields,
  onRefresh,
}) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'mr';

  const [viewMode, setViewMode] = useState<'all' | 'badge_register'>('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [distFilter, setDistFilter] = useState<string>('all');
  const [alphabetFilter, setAlphabetFilter] = useState<AlphabetFilterValue>('ALL');
  const [badgeSearch, setBadgeSearch] = useState('');
  const [badgeStatusFilter, setBadgeStatusFilter] = useState<'all' | 'done' | 'pending'>('all');
  const [selectedParticipant, setSelectedParticipant] = useState<AdminParticipantRow | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return participants.filter((p) => {
      if (q) {
        const match =
          p.full_name.toLowerCase().includes(q) ||
          p.mobile_number.includes(q) ||
          p.registration_code.toLowerCase().includes(q) ||
          (p.locality ?? '').toLowerCase().includes(q);
        if (!match) return false;
      }
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (distFilter === 'badge_done' && !p.badge_distributed_at) return false;
      if (distFilter === 'badge_pending' && p.badge_distributed_at) return false;
      return true;
    });
  }, [distFilter, participants, search, statusFilter]);

  const badgeRegister = useMemo(
    () =>
      filterAlphabeticalBadgeParticipants(participants, {
        alphabetFilter,
        searchQuery: badgeSearch,
        badgeStatusFilter,
      }),
    [alphabetFilter, badgeSearch, badgeStatusFilter, participants]
  );

  const handleStatusChange = async (participantId: string, nextStatus: ParticipantStatus) => {
    setBusyId(participantId);
    setActionError(null);
    try {
      await updateParticipantStatus(eventId, participantId, nextStatus);
      await onRefresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePass = async (p: AdminParticipantRow) => {
    setBusyId(p.id);
    setActionError(null);
    try {
      const next = p.pass_status === 'active' ? 'revoked' : 'active';
      await updateDigitalPassStatus(eventId, p.id, next);
      await onRefresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBadge = async (participantId: string, nextDistributed: boolean) => {
    setBusyId(participantId);
    setActionError(null);
    try {
      await toggleBadgeDistribution(eventId, participantId, nextDistributed, 'live');
      await onRefresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusyId(null);
    }
  };

  const handleExportExcel = async () => {
    setActionError(null);
    try {
      await exportParticipantsExcel(filtered, fields, passPrefix);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('admin.saveError'));
    }
  };

  const handlePrintBadgeList = () => {
    if (typeof document !== 'undefined') {
      document.body.classList.add('printing-badge-a4');
      const cleanup = () => {
        document.body.classList.remove('printing-badge-a4');
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      window.print();
      window.setTimeout(cleanup, 1500);
    } else {
      window.print();
    }
  };

  const handleExportBadgePdf = async () => {
    setExportingPdf(true);
    setActionError(null);
    try {
      await exportBadgeDistributionPdf({
        rows: badgeRegister.rows,
        totalRegistered: badgeRegister.totalRegistered,
        eventTitle: eventTitle || t('common.eventTitle'),
        organizerName: organizerName || t('common.organizationName'),
        editionLabel: editionLabel || passPrefix,
        alphabetLabel: alphabetFilter === 'ALL' ? t('admin.badgeRegister.filterAll') : alphabetFilter,
        lang,
        filePrefix: passPrefix,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setExportingPdf(false);
    }
  };

  const localeTag = lang === 'mr' ? 'mr-IN' : 'en-IN';
  const distributedCountInRegister = badgeRegister.rows.filter((r) => r.badgeDistributed).length;

  return (
    <div className="space-y-5">
      {/* Mode Switcher Tabs (Participants Table vs Traditional Badge Distribution Register) */}
      <div className="no-print flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        <button
          type="button"
          onClick={() => setViewMode('all')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
            viewMode === 'all'
              ? 'bg-[#650E1B] text-[#FFF8ED] border-[#650E1B]'
              : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
          }`}
        >
          <Users className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          <span>{t('admin.participants.viewAllTab')}</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode('badge_register')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
            viewMode === 'badge_register'
              ? 'bg-[#650E1B] text-[#FFF8ED] border-[#650E1B]'
              : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
          }`}
        >
          <Award className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          <span>{t('admin.badgeRegister.tabLabel')}</span>
        </button>
      </div>

      {actionError && (
        <div role="alert" className="no-print border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
          {actionError}
        </div>
      )}

      {viewMode === 'all' ? (
        <>
          {/* Toolbar */}
          <div className="no-print bg-white border border-stone-200 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#650E1B]">
                {t('admin.participants.title')} ({filtered.length})
              </h2>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={filtered.length === 0}
                  onClick={() => exportParticipantsCsv(filtered, fields, passPrefix)}
                  className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('admin.participants.exportCsv')}</span>
                </button>

                <button
                  type="button"
                  disabled={filtered.length === 0}
                  onClick={() => void handleExportExcel()}
                  className="inline-flex items-center gap-1.5 bg-[#650E1B] px-3.5 py-2 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710] disabled:opacity-50 cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#E87524]" aria-hidden="true" />
                  <span>{t('admin.participants.exportExcel')}</span>
                </button>
              </div>
            </div>

            {/* Search & Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="h-4 w-4 text-stone-400 absolute left-3 top-3" aria-hidden="true" />
                <input
                  type="text"
                  aria-label={t('admin.participants.searchPlaceholder')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('admin.participants.searchPlaceholder')}
                  className="w-full min-h-[40px] border border-stone-300 pl-9 pr-3 text-sm"
                />
              </div>

              <select
                aria-label={t('admin.participants.allStatuses')}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-h-[40px] border border-stone-300 px-3 text-sm bg-white"
              >
                <option value="all">{t('admin.participants.allStatuses')}</option>
                <option value="confirmed">{t('admin.participants.statusConfirmed')}</option>
                <option value="pending">{t('admin.participants.statusPending')}</option>
                <option value="cancelled">{t('admin.participants.statusCancelled')}</option>
              </select>

              <select
                aria-label={t('admin.participants.distAll')}
                value={distFilter}
                onChange={(e) => setDistFilter(e.target.value)}
                className="min-h-[40px] border border-stone-300 px-3 text-sm bg-white"
              >
                <option value="all">{t('admin.participants.distAll')}</option>
                <option value="badge_done">{t('admin.participants.badgeDone')}</option>
                <option value="badge_pending">{t('admin.participants.badgePending')}</option>
              </select>
            </div>
          </div>

          {/* Data Table */}
          <div className="bg-white border border-stone-200 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-600">
                <tr>
                  <th className="px-4 py-3">{t('admin.participants.colId')}</th>
                  <th className="px-4 py-3">{t('admin.participants.colDevotee')}</th>
                  <th className="px-4 py-3">{t('admin.participants.colMobile')}</th>
                  <th className="px-4 py-3">{t('admin.participants.colStatus')}</th>
                  <th className="px-4 py-3">{t('admin.participants.colBadge')}</th>
                  <th className="px-4 py-3 text-right">{t('admin.participants.colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                      {t('admin.participants.empty')}
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const hasBadge = Boolean(p.badge_distributed_at);
                    return (
                      <tr key={p.id} className="hover:bg-stone-50/70">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-[#650E1B]">
                          {p.registration_code}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setSelectedParticipant(p)}
                            className="font-medium text-stone-900 hover:text-[#650E1B] underline-offset-2 hover:underline text-left cursor-pointer"
                          >
                            {p.full_name}
                          </button>
                          {p.locality && <div className="text-xs text-stone-500">{p.locality}</div>}
                        </td>
                        <td className="px-4 py-3 text-stone-700 font-mono text-xs">{p.mobile_number}</td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Status for ${p.full_name}`}
                            disabled={busyId === p.id}
                            value={p.status}
                            onChange={(e) =>
                              void handleStatusChange(p.id, e.target.value as ParticipantStatus)
                            }
                            className="border border-stone-300 bg-white px-2 py-1 text-xs font-semibold"
                          >
                            <option value="confirmed">{t('admin.participants.statusConfirmed')}</option>
                            <option value="pending">{t('admin.participants.statusPending')}</option>
                            <option value="cancelled">{t('admin.participants.statusCancelled')}</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              disabled={busyId === p.id || p.status === 'cancelled'}
                              checked={hasBadge}
                              onChange={(e) => void handleToggleBadge(p.id, e.target.checked)}
                              className="h-4 w-4 accent-[#650E1B]"
                            />
                            <span className={hasBadge ? 'font-semibold text-emerald-800' : 'text-stone-500'}>
                              {hasBadge ? t('admin.participants.yes') : t('admin.participants.pendingLabel')}
                            </span>
                          </label>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void handleTogglePass(p)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border cursor-pointer ${
                              p.pass_status === 'active'
                                ? 'border-red-200 text-red-700 hover:bg-red-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {p.pass_status === 'active' ? (
                              <>
                                <ShieldBan className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t('admin.participants.revokePass')}</span>
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t('admin.participants.activatePass')}</span>
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        /* Traditional Event-Day Alphabetical A4 Badge Distribution Register */
        <div className="space-y-4">
          <div className="no-print bg-white border border-stone-200 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#650E1B]">
                  {t('admin.badgeRegister.title')}
                </h2>
                <p className="text-xs text-stone-600 mt-1 max-w-2xl">
                  {t('admin.badgeRegister.subtitle')}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handlePrintBadgeList}
                  className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 text-[#650E1B]" aria-hidden="true" />
                  <span>{t('admin.badgeRegister.printA4Btn')}</span>
                </button>

                <button
                  type="button"
                  disabled={exportingPdf}
                  onClick={() => void handleExportBadgePdf()}
                  className="inline-flex items-center gap-1.5 bg-[#650E1B] px-4 py-2 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710] disabled:opacity-60 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-[#E87524]" aria-hidden="true" />
                  <span>
                    {exportingPdf
                      ? t('admin.badgeRegister.exportingPdf')
                      : t('admin.badgeRegister.exportPdfBtn')}
                  </span>
                </button>
              </div>
            </div>

            {/* Alphabetical Filter Controls */}
            <div className="space-y-2.5 border-t border-stone-100 pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {ALPHABET_RANGES.map((rng) => (
                  <button
                    key={rng.value}
                    type="button"
                    onClick={() => setAlphabetFilter(rng.value)}
                    className={`px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                      alphabetFilter === rng.value
                        ? 'bg-[#650E1B] text-[#FFF8ED] border-[#650E1B]'
                        : 'bg-stone-50 text-stone-700 border-stone-300 hover:bg-stone-100'
                    }`}
                  >
                    {rng.value === 'ALL' ? t('admin.badgeRegister.filterAll') : rng.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1">
                {LETTERS.map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => setAlphabetFilter(letter)}
                    className={`min-w-[28px] px-1.5 py-1 text-[11px] font-bold border cursor-pointer ${
                      alphabetFilter === letter
                        ? 'bg-[#E87524] text-[#160B07] border-[#C95B10]'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    {letter}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="relative">
                  <Search className="h-4 w-4 text-stone-400 absolute left-3 top-3" aria-hidden="true" />
                  <input
                    type="text"
                    aria-label={t('admin.badgeRegister.searchPlaceholder')}
                    value={badgeSearch}
                    onChange={(e) => setBadgeSearch(e.target.value)}
                    placeholder={t('admin.badgeRegister.searchPlaceholder')}
                    className="w-full min-h-[38px] border border-stone-300 pl-9 pr-3 text-sm"
                  />
                </div>

                <select
                  aria-label={t('admin.participants.distAll')}
                  value={badgeStatusFilter}
                  onChange={(e) => setBadgeStatusFilter(e.target.value as 'all' | 'done' | 'pending')}
                  className="min-h-[38px] border border-stone-300 px-3 text-sm bg-white"
                >
                  <option value="all">{t('admin.participants.distAll')}</option>
                  <option value="done">{t('admin.participants.badgeDone')}</option>
                  <option value="pending">{t('admin.participants.badgePending')}</option>
                </select>
              </div>
            </div>
          </div>

          {/* A4 Print-Ready Alphabetical Badge Distribution Register */}
          <section className="badge-register-print-area bg-white border border-stone-300 p-5 sm:p-6">
            {/* Register Header & Summary Totals */}
            <div className="border-b-2 border-[#450609] pb-3 mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#9E3E00]">
                  {organizerName || t('common.organizationName')} • {editionLabel || passPrefix}
                </p>
                <h3 className="text-lg font-bold text-[#450609]">
                  {eventTitle || t('common.eventTitle')} — {t('admin.badgeRegister.sheetHeading')}
                </h3>
                <p className="text-xs text-stone-600 mt-0.5">
                  {t('admin.badgeRegister.manualVerifyNote')}
                </p>
              </div>

              <div className="text-right text-xs">
                <p className="font-bold text-[#450609] text-sm">
                  {t('admin.badgeRegister.totalRegisteredLabel')}:{' '}
                  <span className="font-mono text-base">{badgeRegister.totalRegistered}</span>
                </p>
                <p className="text-stone-600">
                  {t('admin.badgeRegister.showingLabel')}:{' '}
                  <strong>{badgeRegister.rows.length}</strong> •{' '}
                  {t('admin.badgeRegister.distributedLabel')}:{' '}
                  <strong>{distributedCountInRegister}</strong>
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-[#FAF0D7] text-[#450609] border border-stone-400 text-xs uppercase">
                  <tr>
                    <th className="border border-stone-300 px-3 py-2.5 w-16 text-center">
                      {t('admin.badgeRegister.colSerial')}
                    </th>
                    <th className="border border-stone-300 px-3 py-2.5">
                      {t('admin.badgeRegister.colName')}
                    </th>
                    <th className="border border-stone-300 px-3 py-2.5 w-36 text-center">
                      {t('admin.badgeRegister.colMobileLast4')}
                    </th>
                    <th className="border border-stone-300 px-3 py-2.5 w-28 text-center">
                      {t('admin.badgeRegister.colBadgeCheck')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {badgeRegister.rows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="border border-stone-300 px-4 py-8 text-center text-stone-500">
                        {t('admin.badgeRegister.empty')}
                      </td>
                    </tr>
                  ) : (
                    badgeRegister.rows.map((row) => (
                      <tr key={row.participantId} className="hover:bg-stone-50/70">
                        <td className="border border-stone-300 px-3 py-2 text-center font-mono text-xs font-semibold text-[#450609]">
                          {row.serialNo}
                        </td>
                        <td className="border border-stone-300 px-3 py-2 font-medium text-stone-900">
                          {row.fullName}
                        </td>
                        <td className="border border-stone-300 px-3 py-2 text-center font-mono text-xs font-bold tracking-wider text-stone-800">
                          •••• {row.mobileLast4}
                        </td>
                        <td className="border border-stone-300 px-3 py-2 text-center">
                          <label className="inline-flex items-center justify-center cursor-pointer">
                            <input
                              type="checkbox"
                              aria-label={`Badge distributed for ${row.fullName}`}
                              disabled={busyId === row.participantId}
                              checked={row.badgeDistributed}
                              onChange={(e) =>
                                void handleToggleBadge(row.participantId, e.target.checked)
                              }
                              className="h-4 w-4 accent-[#650E1B]"
                            />
                          </label>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr>
                    <td
                      colSpan={4}
                      className="border-t border-stone-300 pt-2.5 text-[11px] text-stone-500"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span>{t('admin.badgeRegister.privacyExclusionNote')}</span>
                        <span>
                          {t('admin.badgeRegister.totalRegisteredLabel')}: {badgeRegister.totalRegistered}
                        </span>
                      </div>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Participant Inspector Modal */}
      {selectedParticipant && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-stone-300 max-w-lg w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-lg text-[#650E1B]">{selectedParticipant.full_name}</h3>
                <p className="font-mono text-xs text-stone-500">{selectedParticipant.registration_code}</p>
              </div>
              <button
                type="button"
                aria-label={t('admin.common.cancel')}
                onClick={() => setSelectedParticipant(null)}
                className="p-1.5 text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="divide-y divide-stone-100 text-sm">
              <div className="py-2 flex justify-between">
                <dt className="text-stone-500">{t('admin.participants.colMobile')}</dt>
                <dd className="font-mono">{selectedParticipant.mobile_number}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-stone-500">{t('admin.participants.ageLabel')}</dt>
                <dd>{selectedParticipant.age ?? selectedParticipant.age_group ?? '—'}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-stone-500">{t('admin.participants.genderLabel')}</dt>
                <dd>{selectedParticipant.gender || '—'}</dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-stone-500 shrink-0">{t('admin.participants.addressLabel')}</dt>
                <dd className="text-right">
                  {selectedParticipant.address || selectedParticipant.locality || '—'}
                </dd>
              </div>
              {selectedParticipant.is_minor && (
                <div className="py-2 space-y-1 bg-amber-50/70 px-2">
                  <dt className="text-xs font-semibold text-amber-900">
                    {t('admin.participants.guardianDetails')}
                  </dt>
                  <dd className="text-xs text-stone-800">
                    {selectedParticipant.guardian_name || '—'} •{' '}
                    <span className="font-mono">{selectedParticipant.guardian_mobile || '—'}</span>
                  </dd>
                </div>
              )}
              <div className="py-2 flex justify-between">
                <dt className="text-stone-500">{t('admin.staff.email')}</dt>
                <dd>{selectedParticipant.email || '—'}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-stone-500">{t('admin.participants.emergencyContact')}</dt>
                <dd className="font-mono">{selectedParticipant.emergency_contact || '—'}</dd>
              </div>
              <div className="py-2 flex justify-between">
                <dt className="text-stone-500">{t('admin.participants.registeredAt')}</dt>
                <dd>{new Date(selectedParticipant.created_at).toLocaleString(localeTag)}</dd>
              </div>
              {(selectedParticipant.responses ?? []).map((resp) => (
                <div key={resp.id} className="py-2 flex justify-between gap-4">
                  <dt className="text-stone-500">{resp.field_key}</dt>
                  <dd className="text-right font-medium">{resp.response_value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
};
