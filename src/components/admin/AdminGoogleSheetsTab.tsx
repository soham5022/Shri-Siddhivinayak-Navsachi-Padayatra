import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { extractSpreadsheetId, formatTimestampIst } from '../../lib/sheetSyncUtils';
import { invokeGoogleSheetsSync, upsertEventSettings } from '../../services/adminService';
import type { EventSettings, SheetSyncSummary } from '../../types/database';

interface AdminGoogleSheetsTabProps {
  eventId: string;
  settings: EventSettings;
  summary: SheetSyncSummary | null;
  accessToken: string;
  onRefresh: () => Promise<void>;
}

export const AdminGoogleSheetsTab: React.FC<AdminGoogleSheetsTabProps> = ({
  eventId,
  settings,
  summary,
  accessToken,
  onRefresh,
}) => {
  const { t } = useTranslation();

  const [enabled, setEnabled] = useState(Boolean(settings.gsheet_enabled));
  const [spreadsheetInput, setSpreadsheetInput] = useState(settings.gsheet_spreadsheet_id ?? '');
  const [worksheetName, setWorksheetName] = useState(
    settings.gsheet_worksheet_name ?? 'Registrations'
  );
  const [summaryWorksheet, setSummaryWorksheet] = useState(
    settings.gsheet_summary_worksheet ?? 'Event Summary'
  );
  const [testSpreadsheetInput, setTestSpreadsheetInput] = useState(
    settings.gsheet_test_spreadsheet_id ?? ''
  );
  const [testWorksheetName, setTestWorksheetName] = useState(
    settings.gsheet_test_worksheet_name ?? 'TEST_Registrations'
  );

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setEnabled(Boolean(settings.gsheet_enabled));
    setSpreadsheetInput(settings.gsheet_spreadsheet_id ?? '');
    setWorksheetName(settings.gsheet_worksheet_name ?? 'Registrations');
    setSummaryWorksheet(settings.gsheet_summary_worksheet ?? 'Event Summary');
    setTestSpreadsheetInput(settings.gsheet_test_spreadsheet_id ?? '');
    setTestWorksheetName(settings.gsheet_test_worksheet_name ?? 'TEST_Registrations');
  }, [settings]);

  const cleanId = extractSpreadsheetId(spreadsheetInput);
  const cleanTestId = extractSpreadsheetId(testSpreadsheetInput);
  const connected = summary?.connected ?? Boolean(enabled && cleanId);
  const syncedCount = summary?.syncedCount ?? 0;
  const pendingCount = summary?.pendingCount ?? 0;
  const failedCount = summary?.failedCount ?? 0;
  const lastSyncFormatted = settings.gsheet_last_sync_at
    ? formatTimestampIst(settings.gsheet_last_sync_at)
    : summary?.lastSyncAt
    ? formatTimestampIst(summary.lastSyncAt)
    : t('admin.googleSheets.never');
  const jobs = summary?.recentJobs ?? [];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('save');
    setFeedback(null);
    try {
      await upsertEventSettings(eventId, {
        gsheet_enabled: enabled,
        gsheet_spreadsheet_id: cleanId || null,
        gsheet_worksheet_name: worksheetName.trim() || 'Registrations',
        gsheet_summary_worksheet: summaryWorksheet.trim() || 'Event Summary',
        gsheet_test_spreadsheet_id: cleanTestId || null,
        gsheet_test_worksheet_name: testWorksheetName.trim() || 'TEST_Registrations',
      });
      await onRefresh();
      setFeedback({ type: 'ok', text: t('admin.saveSuccess') });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : t('admin.saveError'),
      });
    } finally {
      setBusyAction(null);
    }
  };

  const runSyncAction = async (
    action: 'test_connection' | 'process_queue' | 'retry_failed' | 'reconcile'
  ) => {
    setBusyAction(action);
    setFeedback(null);
    try {
      const result = await invokeGoogleSheetsSync(
        {
          action,
          eventId,
          spreadsheetId: cleanId || undefined,
          worksheetName: worksheetName.trim() || 'Registrations',
          summaryWorksheet: summaryWorksheet.trim() || 'Event Summary',
        },
        accessToken
      );

      if (result.errorCode || !result.data) {
        setFeedback({
          type: 'err',
          text: `${action}: ${result.errorCode ?? 'Request failed'}`,
        });
        return;
      }

      if (action === 'test_connection') {
        setFeedback({
          type: 'ok',
          text: `Connected: ${result.data.spreadsheetTitle ?? result.data.spreadsheetId ?? cleanId}`,
        });
      } else {
        setFeedback({
          type: 'ok',
          text: `Processed ${result.data.processed ?? 0} (Synced: ${result.data.synced ?? 0}, Failed: ${result.data.failed ?? 0})`,
        });
      }
      await onRefresh();
    } finally {
      setBusyAction(null);
    }
  };

  const openSpreadsheetUrl = cleanId
    ? `https://docs.google.com/spreadsheets/d/${cleanId}/edit`
    : null;

  return (
    <div className="space-y-6">
      {/* Header & Live Status Banner */}
      <div className="bg-white border border-stone-200 p-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#650E1B] flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-[#E87524]" aria-hidden="true" />
            <span>{t('admin.googleSheets.title')}</span>
          </h2>
          <p className="text-xs text-stone-600 mt-1 max-w-3xl">
            {t('admin.googleSheets.subtitle')}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border ${
            connected
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-amber-50 border-amber-300 text-amber-800'
          }`}
        >
          <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {connected
              ? t('admin.googleSheets.connected')
              : t('admin.googleSheets.disconnected')}
          </span>
        </span>
      </div>

      {/* Sync Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 p-4">
          <p className="text-xs text-stone-500 font-medium">
            {t('admin.googleSheets.syncedRecords')}
          </p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{syncedCount}</p>
        </div>
        <div className="bg-white border border-stone-200 p-4">
          <p className="text-xs text-stone-500 font-medium">
            {t('admin.googleSheets.pendingJobs')}
          </p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{pendingCount}</p>
        </div>
        <div className="bg-white border border-stone-200 p-4">
          <p className="text-xs text-stone-500 font-medium">
            {t('admin.googleSheets.failedJobs')}
          </p>
          <p className="text-2xl font-bold text-red-700 mt-1">{failedCount}</p>
        </div>
        <div className="bg-white border border-stone-200 p-4">
          <p className="text-xs text-stone-500 font-medium">
            {t('admin.googleSheets.lastSync')}
          </p>
          <p className="text-sm font-semibold text-[#650E1B] mt-2">{lastSyncFormatted}</p>
        </div>
      </div>

      {/* Security & Privacy Notice */}
      <div className="border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-1">
        <p className="font-semibold flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-[#650E1B] shrink-0" aria-hidden="true" />
          <span>{t('admin.googleSheets.securityNotice')}</span>
        </p>
        <p className="text-amber-900 pl-5">{t('admin.googleSheets.privacyNote')}</p>
      </div>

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

      {/* Configuration Form */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="bg-white border border-stone-200 p-5 space-y-4"
      >
        <label className="flex items-center gap-2.5 text-sm font-semibold text-[#650E1B] cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-4 w-4 accent-[#650E1B]"
          />
          <span>{t('admin.googleSheets.enabledLabel')}</span>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label
              htmlFor="gsheet-id-input"
              className="block text-xs font-semibold text-stone-700 mb-1"
            >
              {t('admin.googleSheets.spreadsheetIdLabel')}
            </label>
            <input
              id="gsheet-id-input"
              type="text"
              value={spreadsheetInput}
              onChange={(e) => setSpreadsheetInput(e.target.value)}
              placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm font-mono"
            />
            <p className="text-[11px] text-stone-500 mt-1">
              {t('admin.googleSheets.spreadsheetIdHint')}
            </p>
          </div>

          <div>
            <label
              htmlFor="gsheet-tab-reg"
              className="block text-xs font-semibold text-stone-700 mb-1"
            >
              {t('admin.googleSheets.sheetNameLabel')}
            </label>
            <input
              id="gsheet-tab-reg"
              type="text"
              value={worksheetName}
              onChange={(e) => setWorksheetName(e.target.value)}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="gsheet-tab-sum"
              className="block text-xs font-semibold text-stone-700 mb-1"
            >
              {t('admin.googleSheets.summarySheetNameLabel')}
            </label>
            <input
              id="gsheet-tab-sum"
              type="text"
              value={summaryWorksheet}
              onChange={(e) => setSummaryWorksheet(e.target.value)}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="gsheet-test-id-input"
              className="block text-xs font-semibold text-stone-700 mb-1"
            >
              {t('admin.googleSheets.testSpreadsheetIdLabel')}
            </label>
            <input
              id="gsheet-test-id-input"
              type="text"
              value={testSpreadsheetInput}
              onChange={(e) => setTestSpreadsheetInput(e.target.value)}
              placeholder="(Optional dedicated test Spreadsheet ID)"
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm font-mono"
            />
          </div>

          <div>
            <label
              htmlFor="gsheet-test-tab-reg"
              className="block text-xs font-semibold text-stone-700 mb-1"
            >
              {t('admin.googleSheets.testSheetNameLabel')}
            </label>
            <input
              id="gsheet-test-tab-reg"
              type="text"
              value={testWorksheetName}
              onChange={(e) => setTestWorksheetName(e.target.value)}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-stone-100">
          <button
            type="submit"
            disabled={busyAction !== null}
            className="inline-flex items-center gap-1.5 bg-[#650E1B] px-4 py-2 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710] disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5 text-[#E87524]" aria-hidden="true" />
            <span>{t('admin.googleSheets.saveBtn')}</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null || !cleanId}
            onClick={() => void runSyncAction('test_connection')}
            className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
          >
            <Wifi className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>{t('admin.googleSheets.testBtn')}</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null || !cleanId}
            onClick={() => void runSyncAction('process_queue')}
            className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
            <span>{t('admin.googleSheets.syncNowBtn')}</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null || failedCount === 0}
            onClick={() => void runSyncAction('retry_failed')}
            className="inline-flex items-center gap-1.5 border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('admin.googleSheets.retryBtn')}</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null || !cleanId}
            onClick={() => void runSyncAction('reconcile')}
            className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#B44B09]" aria-hidden="true" />
            <span>{t('admin.googleSheets.reconcileBtn')}</span>
          </button>

          {openSpreadsheetUrl && (
            <a
              href={openSpreadsheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border border-[#C9A24D] bg-[#FFF8ED] px-3.5 py-2 text-xs font-semibold text-[#650E1B] hover:bg-[#FAF0D7]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('admin.googleSheets.openSheetBtn')}</span>
            </a>
          )}
        </div>
      </form>

      {/* Outbox Queue Log Table */}
      <section className="bg-white border border-stone-200 p-5 space-y-3">
        <h3 className="font-semibold text-sm text-[#650E1B]">
          {t('admin.googleSheets.queueTitle')}
        </h3>
        {jobs.length === 0 ? (
          <p className="text-xs text-stone-500">{t('admin.googleSheets.noJobs')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500">
                  <th className="py-2 pr-3 font-semibold">{t('admin.googleSheets.colCode')}</th>
                  <th className="py-2 pr-3 font-semibold">{t('admin.googleSheets.colOp')}</th>
                  <th className="py-2 pr-3 font-semibold">{t('admin.googleSheets.colStatus')}</th>
                  <th className="py-2 pr-3 font-semibold">{t('admin.googleSheets.colAttempts')}</th>
                  <th className="py-2 pr-3 font-semibold">{t('admin.googleSheets.colUpdated')}</th>
                  <th className="py-2 font-semibold">{t('admin.googleSheets.colError')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="py-2 pr-3 font-mono font-semibold text-[#650E1B]">
                      {job.registration_code}
                    </td>
                    <td className="py-2 pr-3 text-stone-700">{job.operation_type}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-semibold ${
                          job.sync_status === 'synced'
                            ? 'bg-emerald-50 text-emerald-800'
                            : job.sync_status === 'failed'
                            ? 'bg-red-50 text-red-800'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {job.sync_status}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-stone-600">{job.attempt_count}</td>
                    <td className="py-2 pr-3 text-stone-500">
                      {formatTimestampIst(job.completed_at ?? job.created_at)}
                    </td>
                    <td className="py-2 text-stone-500">{job.last_error ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
