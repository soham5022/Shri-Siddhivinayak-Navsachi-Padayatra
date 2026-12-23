import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { upsertEventSettings } from '../../services/adminService';
import type { ReadinessSummary } from '../../lib/readiness';
import type { EventEdition, EventSettings } from '../../types/database';

export type ReadinessTargetTab =
  | 'readiness'
  | 'settings'
  | 'route_schedule'
  | 'form'
  | 'guidelines_faqs'
  | 'staff';

interface AdminReadinessTabProps {
  event: EventEdition;
  settings: EventSettings;
  readiness: ReadinessSummary;
  onNavigateTab: (tab: ReadinessTargetTab) => void;
  onRefresh: () => Promise<void>;
}

export const AdminReadinessTab: React.FC<AdminReadinessTabProps> = ({
  event,
  settings,
  readiness,
  onNavigateTab,
  onRefresh,
}) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'mr';
  const [savingKey, setSavingKey] = useState<'registration' | 'qr' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleMarkTested = async (which: 'registration' | 'qr') => {
    setSavingKey(which);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const nowIso = new Date().toISOString();
      if (which === 'registration') {
        await upsertEventSettings(event.id, { registration_tested_at: nowIso });
      } else {
        await upsertEventSettings(event.id, { qr_verification_tested_at: nowIso });
      }
      await onRefresh();
      setSuccessMsg(t('admin.saveSuccess'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setSavingKey(null);
    }
  };

  const formatTimestamp = (iso: string | null) => {
    if (!iso) return null;
    try {
      return new Intl.DateTimeFormat(lang === 'mr' ? 'mr-IN' : 'en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const essentialPct = Math.round(
    (readiness.essentialCompletedCount / Math.max(1, readiness.essentialTotalCount)) * 100
  );
  const overallPct = Math.round(
    (readiness.totalCompletedCount / Math.max(1, readiness.totalCount)) * 100
  );

  return (
    <div className="space-y-6">
      {/* Header & Summary Card */}
      <div className="bg-white border border-stone-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B44B09]">
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>{event.edition_year}</span>
            </div>
            <h2 className="text-xl font-bold text-[#650E1B] mt-1">
              {t('admin.readiness.title')}
            </h2>
            <p className="text-sm text-stone-600 mt-1 max-w-2xl">
              {t('admin.readiness.subtitle')}
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 border text-xs font-bold ${
              readiness.canOpenRegistration
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
          >
            {readiness.canOpenRegistration ? (
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            )}
            <span>
              {readiness.canOpenRegistration
                ? t('admin.readiness.readyToOpen')
                : t('admin.readiness.blockedToOpen')}
            </span>
          </div>
        </div>

        {/* Progress Counters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="border border-stone-200 bg-stone-50 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-700 mb-2">
              <span>{t('admin.readiness.essentialProgress')}</span>
              <span>
                {readiness.essentialCompletedCount} / {readiness.essentialTotalCount} ({essentialPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full bg-stone-200 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  readiness.essentialCompletedCount === readiness.essentialTotalCount
                    ? 'bg-emerald-600'
                    : 'bg-[#E87524]'
                }`}
                style={{ width: `${essentialPct}%` }}
              />
            </div>
            {(!event.is_published || event.is_archived) && (
              <p className="mt-2 text-xs text-amber-800 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t('admin.readiness.publishNote')}</span>
              </p>
            )}
          </div>

          <div className="border border-stone-200 bg-stone-50 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-700 mb-2">
              <span>{t('admin.readiness.overallProgress')}</span>
              <span>
                {readiness.totalCompletedCount} / {readiness.totalCount} ({overallPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full bg-stone-200 overflow-hidden">
              <div
                className="h-full bg-[#650E1B] transition-all"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div
          role="status"
          className="border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {successMsg}
        </div>
      )}

      {/* Checklist Rows */}
      <div className="bg-white border border-stone-200 divide-y divide-stone-200">
        {readiness.items.map((item, idx) => {
          const isRegTest = item.key === 'registrationTesting';
          const isQrTest = item.key === 'qrVerificationTesting';
          const testedTimestamp = isRegTest
            ? formatTimestamp(settings.registration_tested_at)
            : isQrTest
            ? formatTimestamp(settings.qr_verification_tested_at)
            : null;

          return (
            <div
              key={item.key}
              className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="pt-0.5 shrink-0">
                  {item.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  ) : item.essential ? (
                    <ShieldAlert className="h-5 w-5 text-amber-600" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-stone-400" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-stone-400">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-semibold text-stone-900">
                      {t(`admin.readiness.items.${item.key}`)}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 border ${
                        item.essential
                          ? 'bg-[#FFF8ED] border-[#C9A24D] text-[#650E1B]'
                          : 'bg-stone-100 border-stone-200 text-stone-600'
                      }`}
                    >
                      {item.essential
                        ? t('admin.readiness.essentialBadge')
                        : t('admin.readiness.optionalBadge')}
                    </span>
                  </div>
                  {testedTimestamp && (
                    <p className="text-xs text-emerald-700 mt-1">
                      {t('admin.readiness.testedOn')} {testedTimestamp}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <span
                  className={`text-xs font-semibold px-2.5 py-1 border ${
                    item.completed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  {item.completed
                    ? t('admin.readiness.completed')
                    : t('admin.readiness.incomplete')}
                </span>

                {(isRegTest || isQrTest) ? (
                  <button
                    type="button"
                    disabled={savingKey !== null}
                    onClick={() => void handleMarkTested(isRegTest ? 'registration' : 'qr')}
                    className="inline-flex items-center gap-1.5 border border-[#650E1B] bg-[#650E1B] text-[#FFF8ED] px-3 py-1.5 text-xs font-semibold hover:bg-[#4E0B15] disabled:opacity-60 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('admin.readiness.markTested')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigateTab(item.targetTab)}
                    className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    <span>{t('admin.readiness.fixAction')}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
