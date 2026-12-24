import React from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatTimestampIst } from '../../lib/sheetSyncUtils';
import type {
  AdminParticipantRow,
  AuditLogRecord,
  EventEdition,
  SheetSyncSummary,
} from '../../types/database';

interface AdminOverviewTabProps {
  event: EventEdition;
  participants: AdminParticipantRow[];
  auditLogs: AuditLogRecord[];
  sheetSyncSummary?: SheetSyncSummary | null;
  onOpenSheetsSettings?: () => void;
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  event,
  participants,
  auditLogs,
  sheetSyncSummary,
  onOpenSheetsSettings,
}) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'mr';
  const total = participants.length;
  const confirmed = participants.filter((p) => p.status === 'confirmed').length;
  const pending = participants.filter((p) => p.status === 'pending').length;
  const cancelled = participants.filter((p) => p.status === 'cancelled').length;
  const checkedIn = participants.filter((p) => Boolean(p.checked_in_at)).length;
  const badges = participants.filter((p) => Boolean(p.badge_distributed_at)).length;
  const coupons = participants.filter((p) => Boolean(p.coupon_distributed_at)).length;

  const attendancePct = confirmed > 0 ? Math.round((checkedIn / confirmed) * 100) : 0;

  const unspecified = t('admin.overview.unspecified');
  const ageCounts = new Map<string, number>();
  const localityCounts = new Map<string, number>();
  for (const p of participants) {
    if (p.status === 'cancelled') continue;
    let ageLabel = p.age_group || unspecified;
    if (p.age != null && Number.isFinite(p.age)) {
      if (p.age < 18) ageLabel = 'Under 18 (<18)';
      else if (p.age <= 35) ageLabel = '18-35';
      else if (p.age <= 55) ageLabel = '36-55';
      else ageLabel = '56+';
    }
    ageCounts.set(ageLabel, (ageCounts.get(ageLabel) ?? 0) + 1);
    const loc = p.locality?.trim() || unspecified;
    localityCounts.set(loc, (localityCounts.get(loc) ?? 0) + 1);
  }

  const topLocalities = [...localityCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#B44B09]">
            {t('admin.overview.selectedEdition')}
          </p>
          <h2 className="text-xl font-bold text-[#650E1B]">
            {lang === 'mr' ? event.title_mr : event.title_en} ({lang === 'mr' ? event.edition_label_mr : event.edition_label_en})
          </h2>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="px-2.5 py-1 bg-stone-100 border border-stone-300 text-stone-700">
            {t('admin.overview.regStatus')}: {event.registration_status.toUpperCase()}
          </span>
          <span
            className={`px-2.5 py-1 border ${
              event.is_published
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            {event.is_published ? t('admin.overview.published') : t('admin.overview.draft')}
          </span>
          {event.is_archived && (
            <span className="px-2.5 py-1 bg-slate-100 border border-slate-300 text-slate-700">
              {t('admin.overview.archived')}
            </span>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: t('admin.overview.totalRegistrations'), value: total, icon: Users, color: 'text-[#650E1B]' },
          { label: t('admin.overview.confirmed'), value: confirmed, icon: CheckCircle2, color: 'text-emerald-700' },
          { label: t('admin.overview.pending'), value: pending, icon: Clock, color: 'text-amber-700' },
          { label: t('admin.overview.cancelled'), value: cancelled, icon: XCircle, color: 'text-red-700' },
          { label: `${t('admin.overview.checkedIn')} (${attendancePct}%)`, value: checkedIn, icon: Users, color: 'text-indigo-700' },
          { label: t('admin.overview.badgesCoupons'), value: `${badges} / ${coupons}`, icon: Award, color: 'text-[#B44B09]' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white border border-stone-200 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-stone-500">{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} aria-hidden="true" />
              </div>
              <div className={`text-2xl font-bold ${card.color}`}>{card.value}</div>
            </div>
          );
        })}
      </div>

      {/* Compact Google Sheets Sync Status Widget */}
      <div className="bg-white border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center border border-stone-200 bg-stone-50 text-[#650E1B]">
            <FileSpreadsheet className="h-5 w-5 text-[#E87524]" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#650E1B]">
                {t('admin.googleSheets.widgetTitle')}
              </h3>
              <span
                className={`px-2 py-0.5 text-[11px] font-bold border ${
                  sheetSyncSummary?.connected
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-amber-50 border-amber-300 text-amber-800'
                }`}
              >
                {sheetSyncSummary?.connected
                  ? t('admin.googleSheets.connected')
                  : t('admin.googleSheets.disconnected')}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              {t('admin.googleSheets.syncedRecords')}:{' '}
              <strong>{sheetSyncSummary?.syncedCount ?? 0}</strong> •{' '}
              {t('admin.googleSheets.pendingJobs')}:{' '}
              <strong>{sheetSyncSummary?.pendingCount ?? 0}</strong> •{' '}
              {t('admin.googleSheets.failedJobs')}:{' '}
              <strong className={sheetSyncSummary?.failedCount ? 'text-red-700' : ''}>
                {sheetSyncSummary?.failedCount ?? 0}
              </strong>{' '}
              • {t('admin.googleSheets.lastSync')}:{' '}
              <span>
                {sheetSyncSummary?.lastSyncAt
                  ? formatTimestampIst(sheetSyncSummary.lastSyncAt)
                  : t('admin.googleSheets.never')}
              </span>
            </p>
          </div>
        </div>

        {onOpenSheetsSettings && (
          <button
            type="button"
            onClick={onOpenSheetsSettings}
            className="border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-[#650E1B] hover:bg-stone-100 cursor-pointer"
          >
            {t('admin.tabs.sheets')}
          </button>
        )}
      </div>

      {/* Analytics & Recent Audit Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-stone-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-stone-800">{t('admin.overview.topLocalities')}</h3>
            <Ticket className="h-4 w-4 text-stone-400" aria-hidden="true" />
          </div>
          {topLocalities.length === 0 ? (
            <p className="text-sm text-stone-500">{t('admin.overview.noAnalytics')}</p>
          ) : (
            <div className="space-y-3">
              {topLocalities.map(([loc, count]) => {
                const widthPct = total > 0 ? Math.max(8, Math.round((count / total) * 100)) : 0;
                return (
                  <div key={loc}>
                    <div className="flex justify-between text-xs font-medium text-stone-700 mb-1">
                      <span>{loc}</span>
                      <span>{count}</span>
                    </div>
                    <div className="h-2 bg-stone-100 overflow-hidden">
                      <div className="h-full bg-[#650E1B]" style={{ width: `${widthPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-3 border-t border-stone-100">
            <h4 className="text-xs font-semibold uppercase text-stone-500 mb-2">
              {t('admin.overview.ageDistribution')}
            </h4>
            {ageCounts.size === 0 ? (
              <p className="text-xs text-stone-500">{t('admin.overview.noAgeData')}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {[...ageCounts.entries()].map(([group, count]) => (
                  <span
                    key={group}
                    className="px-2.5 py-1 text-xs bg-stone-100 border border-stone-200 text-stone-700"
                  >
                    {group}: <strong>{count}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-stone-200 p-5">
          <h3 className="font-semibold text-stone-800 mb-3">{t('admin.overview.recentAudit')}</h3>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-stone-500">{t('admin.overview.noAudit')}</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-xs">
              {auditLogs.slice(0, 8).map((log) => (
                <li key={log.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-semibold text-[#650E1B]">{log.action}</span>
                    <span className="text-stone-500 ml-2">({log.entity_type})</span>
                  </div>
                  <span className="text-stone-400 shrink-0">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
