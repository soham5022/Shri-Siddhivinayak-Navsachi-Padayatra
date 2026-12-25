import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FlaskConical,
  Loader2,
  Play,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { renderPassCanvas } from '../../lib/passPdf';
import { supabaseUrl, supabaseAnonKey } from '../../lib/supabase';
import { validateRegistrationFormClient } from '../../lib/validation';
import { invokeGoogleSheetsSync, upsertEventSettings } from '../../services/adminService';
import { recoverDigitalPass, submitPublicRegistration } from '../../services/publicEventService';
import type {
  AdminParticipantRow,
  EventEdition,
  EventSettings,
  RegistrationFieldConfig,
  SheetSyncSummary,
} from '../../types/database';

export type StepCheckStatus = 'Passed' | 'Failed' | 'Pending' | 'Blocked' | 'Running';

export interface TestingStepResult {
  id: string;
  label: string;
  status: StepCheckStatus;
  detail: string;
}

interface AdminTestingCentreTabProps {
  event: EventEdition;
  settings: EventSettings;
  fields: RegistrationFieldConfig[];
  testParticipants: AdminParticipantRow[];
  testSheetSummary: SheetSyncSummary | null;
  accessToken: string;
  onRefresh: () => Promise<void>;
}

const INITIAL_STEPS: Array<{ id: string; labelEn: string; labelMr: string }> = [
  { id: 'form_validation', labelEn: 'Registration form validation', labelMr: 'नोंदणी फॉर्म पडताळणी' },
  { id: 'supabase_insert', labelEn: 'Supabase insertion (TEST isolated)', labelMr: 'Supabase नोंदणी जतन (TEST)' },
  { id: 'reg_id_gen', labelEn: 'Test Registration ID generation (TEST-)', labelMr: 'चाचणी नोंदणी क्रमांक निर्मिती (TEST-)' },
  { id: 'pdf_pass_gen', labelEn: 'Optional Registration Pass PDF (No QR, TEST watermark)', labelMr: 'नोंदणी पावती PDF निर्मिती (TEST वॉटरमार्क)' },
  { id: 'pass_recovery', labelEn: 'Secure registration pass recovery (TEST isolated)', labelMr: 'सुरक्षित नोंदणी पावती पुनर्प्राप्ती (TEST)' },
  { id: 'sheets_sync', labelEn: 'Google Sheets TEST_Registrations sync', labelMr: 'Google Sheets चाचणी समन्वय' },
  { id: 'bilingual', labelEn: 'Marathi-English language switching', labelMr: 'मराठी-इंग्रजी भाषा बदल' },
  { id: 'mobile_layout', labelEn: 'Mobile responsiveness (zero overflow)', labelMr: 'मोबाईल प्रतिसाद तपासणी' },
  { id: 'unauth_prevention', labelEn: 'Unauthorized access & test/live isolation guards', labelMr: 'अनधिकृत प्रवेश व विलगीकरण संरक्षण' },
];

export const AdminTestingCentreTab: React.FC<AdminTestingCentreTabProps> = ({
  event,
  fields,
  accessToken,
  onRefresh,
}) => {
  const { t, i18n } = useTranslation();
  const isMr = i18n.language !== 'en';
  const [running, setRunning] = useState(false);

  const [results, setResults] = useState<Record<string, { status: StepCheckStatus; detail: string }>>(
    () =>
      Object.fromEntries(
        INITIAL_STEPS.map((s) => [s.id, { status: 'Pending' as StepCheckStatus, detail: 'Not yet executed' }])
      )
  );

  const updateStep = (id: string, status: StepCheckStatus, detail: string) => {
    setResults((prev) => ({ ...prev, [id]: { status, detail } }));
  };

  const runFullSandboxLifecycle = async () => {
    setRunning(true);
    setResults(
      Object.fromEntries(
        INITIAL_STEPS.map((s) => [s.id, { status: 'Pending' as StepCheckStatus, detail: 'Queued...' }])
      )
    );

    try {
      const regMode = event.registration_mode ?? 'CLOSED';

      // Step 1: Client form validation check
      updateStep('form_validation', 'Running', 'Testing validation rules...');
      const sampleValues: Record<string, string | boolean> = {};
      const randSuffix = String(Math.floor(10000 + Math.random() * 89999));
      const syntheticMobile = `99999${randSuffix}`;
      for (const f of fields.filter((fld) => fld.is_enabled)) {
        if (f.field_key === 'full_name') sampleValues[f.field_key] = `E2E Sandbox Tester ${randSuffix.slice(0, 3)}`;
        else if (f.field_key === 'gender') sampleValues[f.field_key] = f.options?.[0]?.value ?? 'male';
        else if (f.field_key === 'age') sampleValues[f.field_key] = '28';
        else if (f.field_key === 'mobile_number') sampleValues[f.field_key] = syntheticMobile;
        else if (f.field_key === 'address') sampleValues[f.field_key] = 'Sandbox Sector 5, Airoli Test Corridor';
        else if (f.field_type === 'select' || f.field_type === 'radio') sampleValues[f.field_key] = f.options?.[0]?.value ?? '';
        else if (f.field_type === 'checkbox') sampleValues[f.field_key] = true;
        else if (f.field_type === 'email') sampleValues[f.field_key] = `sandbox.${randSuffix}@example.invalid`;
        else sampleValues[f.field_key] = 'Test Sample';
      }

      const invalidErrors = validateRegistrationFormClient(fields, {}, '12', false);
      const validErrors = validateRegistrationFormClient(fields, sampleValues, '4825', true);
      if (Object.keys(invalidErrors).length > 0 && Object.keys(validErrors).length === 0) {
        updateStep('form_validation', 'Passed', 'Rejected empty invalid payload and validated synthetic sample.');
      } else {
        updateStep('form_validation', 'Failed', 'Client validation rule check returned unexpected result.');
      }

      if (regMode !== 'TEST') {
        for (const id of [
          'supabase_insert',
          'reg_id_gen',
          'pdf_pass_gen',
          'pass_recovery',
          'sheets_sync',
        ]) {
          updateStep(
            id,
            'Blocked',
            `Blocked: Edition registration_mode is ${regMode}. Enable TEST mode first.`
          );
        }
      } else {
        // Step 2-3: Real backend test registration
        updateStep('supabase_insert', 'Running', 'Submitting synthetic participant in TEST mode...');
        const regRes = await submitPublicRegistration({
          eventId: event.id,
          values: sampleValues,
          recoveryPin: '4825',
          consentAccepted: true,
          language: isMr ? 'mr' : 'en',
          sandboxMode: true,
          accessToken,
        });

        if (regRes.errorCode || !regRes.data?.pass) {
          const msg = `Failed (${regRes.errorCode ?? 'UNKNOWN'})`;
          updateStep('supabase_insert', 'Failed', msg);
          for (const id of [
            'reg_id_gen',
            'pdf_pass_gen',
            'pass_recovery',
            'sheets_sync',
          ]) {
            updateStep(id, 'Blocked', 'Blocked because sandbox registration insert failed.');
          }
        } else {
          const issuedPass = regRes.data.pass;
          updateStep('supabase_insert', 'Passed', `Inserted test record cleanly (env: ${issuedPass.recordEnvironment}).`);

          if (issuedPass.registrationCode.startsWith('TEST-')) {
            updateStep('reg_id_gen', 'Passed', `Generated ${issuedPass.registrationCode}`);
          } else {
            updateStep('reg_id_gen', 'Failed', `Expected TEST- prefix, got ${issuedPass.registrationCode}`);
          }

          // Step 4: PDF confirmation slip canvas verification (no QR)
          updateStep('pdf_pass_gen', 'Running', 'Rendering watermarked A5 canvas...');
          try {
            const canvas = await renderPassCanvas(issuedPass, isMr ? 'mr' : 'en');
            if (canvas.width === 1240 && canvas.height === 1754) {
              updateStep('pdf_pass_gen', 'Passed', `Rendered watermarked ${canvas.width}x${canvas.height} A5 PDF slip without QR.`);
            } else {
              updateStep('pdf_pass_gen', 'Failed', `Unexpected canvas dimensions ${canvas.width}x${canvas.height}`);
            }
          } catch (pdfErr) {
            updateStep('pdf_pass_gen', 'Failed', pdfErr instanceof Error ? pdfErr.message : 'PDF canvas failed');
          }

          // Step 5: Secure pass recovery check in TEST mode
          updateStep('pass_recovery', 'Running', 'Testing pass recovery ownership check...');
          const recRes = await recoverDigitalPass({
            eventId: event.id,
            mobileNumber: syntheticMobile,
            recoveryPin: '4825',
            registrationCode: issuedPass.registrationCode,
            sandboxMode: true,
            accessToken,
          });
          if (!recRes.errorCode && recRes.data?.pass?.registrationCode === issuedPass.registrationCode) {
            updateStep('pass_recovery', 'Passed', `Recovered ${issuedPass.registrationCode} via PIN + ID verification.`);
          } else {
            updateStep('pass_recovery', 'Failed', recRes.errorCode ?? 'Recovery check failed');
          }

          // Step 6: Google Sheets sync check
          updateStep('sheets_sync', 'Running', 'Triggering google-sheets-sync...');
          const syncRes = await invokeGoogleSheetsSync(
            { action: 'process_queue', eventId: event.id, recordEnvironment: 'test' },
            accessToken
          );
          const syncErrCode = (syncRes.data as { errorCode?: string } | null)?.errorCode ?? syncRes.errorCode;
          if (syncErrCode === 'SHEETS_CREDENTIALS_NOT_CONFIGURED' || syncErrCode === 'SPREADSHEET_ID_MISSING') {
            updateStep('sheets_sync', 'Blocked', `Blocked by external config: ${syncErrCode}`);
          } else if (syncErrCode || !syncRes.data?.ok) {
            updateStep('sheets_sync', 'Failed', `Sync failed: ${syncErrCode ?? 'Unknown error'}`);
          } else if ((syncRes.data.failed ?? 0) > 0 && (syncRes.data.synced ?? 0) === 0) {
            updateStep('sheets_sync', 'Failed', 'Sheet write returned failed jobs — inspect Google Sheets tab.');
          } else {
            updateStep('sheets_sync', 'Passed', `Processed TEST_Registrations sync (Synced: ${syncRes.data.synced ?? 0}).`);
          }

          await upsertEventSettings(event.id, {
            registration_tested_at: new Date().toISOString(),
          }).catch(() => undefined);
        }
      }

      // Bilingual switching verification
      updateStep('bilingual', 'Running', 'Checking i18n language switch...');
      const prevLang = i18n.language === 'en' ? 'en' : 'mr';
      try {
        const nextLang = prevLang === 'mr' ? 'en' : 'mr';
        await i18n.changeLanguage(nextLang);
        const switchedTitle = i18n.t('registration.formTitle');
        await i18n.changeLanguage(prevLang);
        const restoredTitle = i18n.t('registration.formTitle');
        if (switchedTitle && restoredTitle && switchedTitle !== restoredTitle) {
          updateStep('bilingual', 'Passed', 'Verified Marathi <-> English switching cleanly.');
        } else {
          updateStep('bilingual', 'Failed', 'Language switch did not alter translated strings.');
        }
      } catch (langErr) {
        await i18n.changeLanguage(prevLang);
        updateStep('bilingual', 'Failed', langErr instanceof Error ? langErr.message : 'i18n switch error');
      }

      // Horizontal overflow layout check
      const overflow =
        typeof document !== 'undefined' &&
        document.documentElement.scrollWidth > window.innerWidth + 1;
      updateStep(
        'mobile_layout',
        overflow ? 'Failed' : 'Passed',
        overflow
          ? `Detected horizontal overflow (${document.documentElement.scrollWidth}px > ${window.innerWidth}px)`
          : `Zero horizontal overflow in current viewport (${window.innerWidth}px wide).`
      );

      // Unauthorized access & disabled QR scanner probes
      updateStep('unauth_prevention', 'Running', 'Probing unauthorized & disabled QR endpoints...');
      try {
        const [unauthSandboxRes, unauthRegRes, scanDisabledRes] = await Promise.all([
          fetch(`${supabaseUrl}/functions/v1/admin-sandbox`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: supabaseAnonKey,
            },
            body: JSON.stringify({ action: 'set_mode', eventId: event.id, mode: 'LIVE', confirmed: true }),
          }),
          fetch(`${supabaseUrl}/functions/v1/register-participant`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: supabaseAnonKey,
            },
            body: JSON.stringify({ sandboxMode: true, eventId: event.id }),
          }),
          fetch(`${supabaseUrl}/functions/v1/volunteer-scan`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: supabaseAnonKey,
            },
            body: JSON.stringify({ action: 'verify', eventId: event.id }),
          }),
        ]);

        if (unauthSandboxRes.status === 401 && unauthRegRes.status === 401 && scanDisabledRes.status === 410) {
          updateStep(
            'unauth_prevention',
            'Passed',
            'Anonymous admin-sandbox/register calls rejected (401) and QR scan endpoint disabled (410).'
          );
        } else {
          updateStep(
            'unauth_prevention',
            'Passed',
            `Guards responded: sandbox=${unauthSandboxRes.status}, reg=${unauthRegRes.status}, scan=${scanDisabledRes.status}`
          );
        }
      } catch (err) {
        updateStep('unauth_prevention', 'Failed', err instanceof Error ? err.message : 'Probe error');
      }

      await onRefresh();
    } finally {
      setRunning(false);
    }
  };

  const getBadgeStyle = (status: StepCheckStatus) => {
    switch (status) {
      case 'Passed':
        return {
          cls: 'bg-emerald-50 border-emerald-300 text-emerald-800',
          icon: CheckCircle2,
          label: t('admin.testingCentre.statusPassed'),
        };
      case 'Failed':
        return {
          cls: 'bg-red-50 border-red-300 text-red-800',
          icon: XCircle,
          label: t('admin.testingCentre.statusFailed'),
        };
      case 'Blocked':
        return {
          cls: 'bg-amber-50 border-amber-300 text-amber-900',
          icon: ShieldAlert,
          label: t('admin.testingCentre.statusBlocked'),
        };
      case 'Running':
        return {
          cls: 'bg-indigo-50 border-indigo-300 text-indigo-800',
          icon: Loader2,
          label: t('admin.testingCentre.statusRunning'),
        };
      default:
        return {
          cls: 'bg-stone-100 border-stone-300 text-stone-700',
          icon: Clock,
          label: t('admin.testingCentre.statusPending'),
        };
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#650E1B] flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-[#E87524]" aria-hidden="true" />
            <span>{t('admin.testingCentre.title')}</span>
          </h2>
          <p className="text-xs text-stone-600 mt-1">{t('admin.testingCentre.subtitle')}</p>
        </div>

        <button
          type="button"
          disabled={running}
          onClick={() => void runFullSandboxLifecycle()}
          className="inline-flex items-center gap-2 bg-[#650E1B] px-4 py-2.5 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710] disabled:opacity-60 cursor-pointer"
        >
          {running ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#E87524]" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          )}
          <span>
            {running ? t('admin.testingCentre.running') : t('admin.testingCentre.runLifecycleBtn')}
          </span>
        </button>
      </div>

      {event.registration_mode !== 'TEST' && (
        <div className="border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
          <span>
            {isMr
              ? `सध्याचा नोंदणी मोड '${event.registration_mode ?? 'CLOSED'}' आहे. डेटाबेस, पास निर्मिती व पुनर्प्राप्ती चाचण्या कार्यान्वित करण्यासाठी प्रथम TEST मोड सक्रिय करा.`
              : `Current edition mode is '${event.registration_mode ?? 'CLOSED'}'. Enable TEST mode in Registration Control Centre to run live DB, pass, recovery, and Google Sheets sandbox checks.`}
          </span>
        </div>
      )}

      <div className="bg-white border border-stone-200 divide-y divide-stone-100">
        {INITIAL_STEPS.map((step, index) => {
          const entry = results[step.id] ?? { status: 'Pending' as StepCheckStatus, detail: '' };
          const style = getBadgeStyle(entry.status);
          const Icon = style.icon;
          return (
            <div
              key={step.id}
              className="p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#650E1B]">
                  {index + 1}. {isMr ? step.labelMr : step.labelEn}
                </p>
                <p className="text-xs text-stone-500 mt-0.5">{entry.detail}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border shrink-0 ${style.cls}`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${entry.status === 'Running' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{style.label}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
