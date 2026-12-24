import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FlaskConical,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DigitalPassCard } from '../components/DigitalPassCard';
import { RegistrationFormBody } from '../components/RegistrationFormBody';
import { SacredKalashCrest, TwentyOneEditionCrest } from '../components/SacredMotifs';
import { useAuth } from '../context/AuthContext';
import {
  fetchAllEvents,
  fetchEditionContent,
  fetchEventSettings,
} from '../services/adminService';
import type {
  DigitalPassPayload,
  EventEdition,
  EventSettings,
  RegistrationFieldConfig,
} from '../types/database';
import type { SupportedLanguage } from '../types/padayatra';

export const AdminTestRegistrationPage: React.FC = () => {
  const { session } = useAuth();
  const { t, i18n } = useTranslation();
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get('preview') === '1';
  const requestedEventId = searchParams.get('event') ?? '';

  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';
  const [event, setEvent] = useState<EventEdition | null>(null);
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [fields, setFields] = useState<RegistrationFieldConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [issuedPass, setIssuedPass] = useState<DigitalPassPayload | null>(null);

  const loadSandboxTarget = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAllEvents();
      const chosen =
        (requestedEventId ? list.find((e) => e.id === requestedEventId) : undefined) ??
        list.find((e) => e.is_current) ??
        list[0];

      if (!chosen) {
        setError('No annual edition configured.');
        return;
      }

      const [evSettings, evFields] = await Promise.all([
        fetchEventSettings(chosen.id),
        fetchEditionContent<RegistrationFieldConfig>('registration_fields', chosen.id),
      ]);

      setEvent(chosen);
      setSettings(evSettings);
      setFields(evFields);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load registration sandbox.');
    } finally {
      setLoading(false);
    }
  }, [requestedEventId]);

  useEffect(() => {
    void loadSandboxTarget();
  }, [loadSandboxTarget]);

  const organizerTitle = event
    ? lang === 'mr'
      ? settings?.organizer_name_mr || t('common.organizationName')
      : settings?.organizer_name_en || t('common.organizationName')
    : '';
  const eventYear = event ? (lang === 'mr' ? event.edition_label_mr : event.edition_label_en) : '';

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF5DF] text-[#160B07]">
      {/* Protected Test Mode Top Bar */}
      <div
        role="region"
        aria-label="Sandbox Test Banner"
        className="sticky top-0 z-40 border-b-2 border-amber-500 bg-amber-100 px-4 py-2.5 text-amber-950 shadow-xs"
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-extrabold sm:text-sm">
            <FlaskConical className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
            <span className="devanagari-safe">{t('admin.sandbox.testBanner')}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void i18n.changeLanguage(lang === 'mr' ? 'en' : 'mr')}
              className="inline-flex items-center gap-1 border border-amber-700/40 bg-white px-2.5 py-1 text-xs font-semibold text-amber-950 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'mr' ? 'EN' : 'मराठी'}</span>
            </button>
            <Link
              to="/admin/settings/registration"
              className="inline-flex items-center gap-1.5 border border-[#450609] bg-[#450609] px-3 py-1 text-xs font-semibold text-[#FFF5DF] hover:bg-[#650E1B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('admin.sandbox.backToControl')}</span>
            </Link>
          </div>
        </div>
      </div>

      <main className="temple-paper-surface flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-3xl px-4 sm:px-8">
          {/* Identical Registration Page Header Lockup */}
          <div className="mb-8 text-center">
            <div className="mb-3 flex flex-col items-center gap-2.5">
              <div className="flex items-center gap-3">
                <SacredKalashCrest className="h-8 w-8" />
                <TwentyOneEditionCrest
                  className="h-20 w-20"
                  label={lang === 'mr' ? '२१' : '21'}
                  subLabel={lang === 'mr' ? 'वर्ष २१ वे' : '21st Edition'}
                />
              </div>
              {organizerTitle && (
                <p className="devanagari-safe text-xs font-bold uppercase tracking-widest text-[#9E3E00]">
                  {organizerTitle} • {eventYear}
                </p>
              )}
              <span className="inline-flex items-center gap-1.5 border border-amber-700 bg-amber-100 px-3 py-1 text-xs font-bold text-amber-950">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-800" aria-hidden="true" />
                <span>{t('registration.freeBadge')}</span>
              </span>
            </div>

            <h1 className="font-display devanagari-safe text-2xl font-bold text-[#450609] sm:text-3xl">
              {t('registration.formTitle')}
            </h1>
            <p className="mt-2 devanagari-safe text-xs text-[#650E1B] sm:text-sm">
              {t('admin.sandbox.testPageSubtitle')}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 border border-red-400 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="border border-[#D4AF37]/50 bg-[#FAF0D7]/70 p-8 text-center text-sm text-[#650E1B]">
              {t('common.loading')}
            </div>
          ) : !event ? null : issuedPass ? (
            <div className="space-y-6">
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 border border-emerald-400 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                  <span>
                    {lang === 'mr'
                      ? `चाचणी नोंदणी यशस्वी: ${issuedPass.registrationCode}`
                      : `Sandbox Test Registration Succeeded: ${issuedPass.registrationCode}`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setIssuedPass(null)}
                    className="border border-[#450609] bg-white px-3 py-1.5 text-xs font-semibold text-[#450609] cursor-pointer"
                  >
                    {lang === 'mr' ? 'पुढील चाचणी नोंदणी करा' : 'Submit Another Test Entry'}
                  </button>
                  <Link
                    to="/admin/settings/registration"
                    className="bg-[#450609] px-3 py-1.5 text-xs font-semibold text-[#FFF5DF]"
                  >
                    {t('admin.sandbox.testScannerTitle')}
                  </Link>
                </div>
              </div>

              <DigitalPassCard pass={issuedPass} />
            </div>
          ) : (
            <div className="space-y-4">
              {!isPreview && event.registration_mode !== 'TEST' && (
                <div
                  role="alert"
                  className="border border-amber-400 bg-amber-50 p-4 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3"
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                    <span>{t('registrationValidation.SANDBOX_TEST_MODE_REQUIRED')}</span>
                  </span>
                  <Link
                    to="/admin/settings/registration"
                    className="underline font-bold text-[#450609]"
                  >
                    {t('admin.sandbox.controlLink')}
                  </Link>
                </div>
              )}

              <RegistrationFormBody
                event={event}
                fields={fields}
                sandboxMode={true}
                previewOnly={isPreview}
                accessToken={session?.access_token}
                onSuccess={(pass) => setIssuedPass(pass)}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
