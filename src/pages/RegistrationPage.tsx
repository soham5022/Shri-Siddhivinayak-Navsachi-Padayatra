import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  KeyRound,
  Lock,
  QrCode,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { RegistrationModal } from '../components/RegistrationModal';
import { TempleDivider } from '../components/SacredMotifs';
import { usePublicEvent } from '../context/EventContext';
import {
  isSensitiveFieldDefinition,
  validateRegistrationFormClient,
} from '../lib/validation';
import {
  saveActivePassToSession,
  submitPublicRegistration,
} from '../services/publicEventService';
import type { SupportedLanguage } from '../types/padayatra';

export const RegistrationPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle, loading } = usePublicEvent();
  const navigate = useNavigate();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';

  const [modalOpen, setModalOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [recoveryPin, setRecoveryPin] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitErrorCode, setSubmitErrorCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  React.useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const activeFields = useMemo(
    () =>
      bundle.registrationFields.filter(
        (f) => f.is_enabled && !isSensitiveFieldDefinition(f.field_key, f.label_mr, f.label_en)
      ),
    [bundle.registrationFields]
  );

  const regStatus = bundle.event.registration_status;
  const eventYear = lang === 'mr' ? bundle.event.edition_label_mr : bundle.event.edition_label_en;

  const setFieldValue = (key: string, val: string | boolean) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitErrorCode(null);

    const validationErrors = validateRegistrationFormClient(
      activeFields,
      values,
      recoveryPin,
      consentAccepted
    );

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitPublicRegistration({
        eventId: bundle.event.id,
        values,
        recoveryPin,
        consentAccepted,
        language: lang,
        honeypot,
      });

      if (result.errorCode || !result.data?.pass) {
        if (
          result.errorCode === 'VALIDATION_FAILED' &&
          result.errorDetails &&
          typeof result.errorDetails === 'object' &&
          'errors' in result.errorDetails &&
          Array.isArray((result.errorDetails as { errors?: Array<{ field: string; code: string }> }).errors)
        ) {
          const serverFieldErrs: Record<string, string> = {};
          for (const item of (result.errorDetails as { errors: Array<{ field: string; code: string }> }).errors) {
            serverFieldErrs[item.field] = item.code;
          }
          setFieldErrors(serverFieldErrs);
        } else {
          setSubmitErrorCode(result.errorCode ?? 'submitError');
        }
        return;
      }

      saveActivePassToSession(result.data.pass);
      navigate(`/pass/${result.data.pass.registrationCode}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8ED] text-[#302018]">
      <Navbar onOpenRegistrationNotice={() => setModalOpen(true)} />

      <main className="flex-1 temple-paper-surface py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <div className="text-center mb-10">
            <span className="inline-block text-xs font-semibold tracking-widest uppercase text-[#B44B09] mb-2">
              {t('hero.badge', { year: eventYear })}
            </span>
            <h1 className="font-display devanagari-safe text-3xl sm:text-4xl font-semibold text-[#650E1B] mb-3">
              {t('registration.formTitle')}
            </h1>
            <TempleDivider className="mb-4" />
            <p className="text-sm sm:text-base text-[#5C463B]">
              {t('registration.formSubtitle')}
            </p>
          </div>

          {!isOnline && (
            <div
              role="alert"
              className="mb-6 flex items-center gap-2 border border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-950"
            >
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('common.offlineBanner')}</span>
            </div>
          )}

          {loading ? (
            <div className="border border-[#C9A24D]/60 bg-[#F6EBDA]/60 p-8 text-center text-sm text-[#5C463B]">
              {t('common.loading')}
            </div>
          ) : regStatus !== 'open' ? (
            <div className="border border-[#C9A24D]/70 bg-[#FFF8ED] p-8 sm:p-10 text-center shadow-sm">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#C9A24D] bg-[#F6EBDA] text-[#650E1B]">
                {regStatus === 'closed' ? (
                  <Lock className="h-6 w-6" />
                ) : (
                  <CalendarClock className="h-6 w-6 text-[#E87524]" />
                )}
              </div>
              <h2 className="font-display devanagari-safe text-2xl font-semibold text-[#650E1B] mb-3">
                {regStatus === 'closed'
                  ? t('registration.closedTitle')
                  : t('registration.modalTitle')}
              </h2>
              <p className="text-sm sm:text-base text-[#302018] leading-relaxed max-w-xl mx-auto mb-6">
                {regStatus === 'closed'
                  ? t('registration.closedBody')
                  : t('registration.modalBody')}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {regStatus === 'closed' && (
                  <Link
                    to="/pass"
                    className="inline-flex min-h-[44px] items-center gap-2 bg-[#E87524] px-6 py-2.5 text-sm font-semibold text-[#302018] hover:bg-[#f08437]"
                  >
                    <QrCode className="h-4 w-4" aria-hidden="true" />
                    <span>{t('hero.passCta')}</span>
                  </Link>
                )}
                <Link
                  to="/"
                  className="inline-flex min-h-[44px] items-center border border-[#C9A24D] bg-[#650E1B] px-6 py-2.5 text-sm font-medium text-[#FFF8ED] hover:bg-[#440710]"
                >
                  {t('common.backToHome')}
                </Link>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="border border-[#C9A24D]/70 bg-[#FFF8ED] p-6 sm:p-9 shadow-sm space-y-6"
            >
              {/* Privacy Reassurance Banner */}
              <div className="flex items-start gap-3 border border-[#C9A24D]/50 bg-[#F6EBDA]/80 px-4 py-3 text-xs sm:text-sm text-[#302018]">
                <ShieldCheck className="h-5 w-5 text-[#650E1B] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#650E1B]">
                    {(lang === 'mr' ? bundle.settings.privacy_notice_mr : bundle.settings.privacy_notice_en) ||
                      t('registration.privacyNote')}
                  </p>
                </div>
              </div>

              {/* Honeypot (hidden from genuine users) */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website_hp">Website</label>
                <input
                  id="website_hp"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {submitErrorCode && (
                <div
                  role="alert"
                  className="border border-red-800/40 bg-red-50 px-4 py-3.5 text-sm text-red-900 space-y-2"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t(`registrationValidation.${submitErrorCode}`, { defaultValue: t('registrationValidation.submitError') })}</span>
                  </div>
                  {submitErrorCode === 'DUPLICATE_REGISTRATION' && (
                    <div className="pl-7">
                      <Link
                        to="/pass"
                        className="inline-flex items-center gap-1.5 font-semibold text-[#650E1B] underline underline-offset-4 hover:text-[#B44B09]"
                      >
                        <QrCode className="h-4 w-4" aria-hidden="true" />
                        <span>{t('registration.recoverExistingLink')}</span>
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* Dynamic Configurable Form Fields */}
              <div className="space-y-5">
                {activeFields.map((field) => {
                  const fieldId = `reg-field-${field.field_key}`;
                  const errCode = fieldErrors[field.field_key];
                  const label = lang === 'mr' ? field.label_mr : field.label_en;
                  const placeholder =
                    (lang === 'mr' ? field.placeholder_mr : field.placeholder_en) ?? '';
                  const helpText = lang === 'mr' ? field.help_text_mr : field.help_text_en;
                  const val = values[field.field_key];

                  if (field.field_type === 'checkbox') {
                    return (
                      <div key={field.id} className="space-y-1.5">
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            id={fieldId}
                            type="checkbox"
                            checked={Boolean(val)}
                            onChange={(e) => setFieldValue(field.field_key, e.target.checked)}
                            aria-invalid={Boolean(errCode)}
                            aria-describedby={errCode ? `${fieldId}-err` : undefined}
                            className="mt-1 h-4 w-4 accent-[#650E1B]"
                          />
                          <span className="text-sm font-medium text-[#302018]">
                            {label}
                            {field.is_required && <span className="text-[#B44B09] ml-1">*</span>}
                          </span>
                        </label>
                        {errCode && (
                          <p id={`${fieldId}-err`} role="alert" className="text-xs text-red-700 font-medium">
                            {t(`registrationValidation.${errCode}`)}
                          </p>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div key={field.id} className="space-y-1.5">
                      <label
                        htmlFor={fieldId}
                        className="flex items-center justify-between text-sm font-semibold text-[#302018]"
                      >
                        <span>
                          {label}
                          {field.is_required && <span className="text-[#B44B09] ml-1">*</span>}
                        </span>
                        {field.is_required && (
                          <span className="text-[11px] font-normal text-[#5C463B]">
                            {t('registration.requiredMark')}
                          </span>
                        )}
                      </label>

                      {field.field_type === 'select' ? (
                        <select
                          id={fieldId}
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) => setFieldValue(field.field_key, e.target.value)}
                          aria-invalid={Boolean(errCode)}
                          aria-describedby={errCode ? `${fieldId}-err` : undefined}
                          className="w-full min-h-[44px] border border-[#C9A24D] bg-white px-3.5 py-2 text-sm text-[#302018]"
                        >
                          <option value="">{placeholder || '—'}</option>
                          {field.options.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {lang === 'mr' ? opt.label_mr : opt.label_en}
                            </option>
                          ))}
                        </select>
                      ) : field.field_type === 'textarea' ? (
                        <textarea
                          id={fieldId}
                          rows={3}
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) => setFieldValue(field.field_key, e.target.value)}
                          placeholder={placeholder}
                          aria-invalid={Boolean(errCode)}
                          aria-describedby={errCode ? `${fieldId}-err` : undefined}
                          className="w-full border border-[#C9A24D] bg-white px-3.5 py-2.5 text-sm text-[#302018]"
                        />
                      ) : (
                        <input
                          id={fieldId}
                          type={field.field_type}
                          inputMode={field.field_type === 'tel' ? 'numeric' : undefined}
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) => setFieldValue(field.field_key, e.target.value)}
                          placeholder={placeholder}
                          aria-invalid={Boolean(errCode)}
                          aria-describedby={errCode ? `${fieldId}-err` : undefined}
                          className="w-full min-h-[44px] border border-[#C9A24D] bg-white px-3.5 py-2 text-sm text-[#302018]"
                        />
                      )}

                      {helpText && <p className="text-xs text-[#5C463B]">{helpText}</p>}
                      {errCode && (
                        <p id={`${fieldId}-err`} role="alert" className="text-xs text-red-700 font-medium">
                          {t(`registrationValidation.${errCode}`)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Pass Recovery Security PIN */}
              <div className="border-t border-[#C9A24D]/40 pt-5 space-y-1.5">
                <label
                  htmlFor="reg-recovery-pin"
                  className="flex items-center gap-2 text-sm font-semibold text-[#650E1B]"
                >
                  <KeyRound className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
                  <span>
                    {t('registration.recoveryPinLabel')} <span className="text-[#B44B09]">*</span>
                  </span>
                </label>
                <input
                  id="reg-recovery-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={recoveryPin}
                  onChange={(e) => {
                    setRecoveryPin(e.target.value.replace(/\D/g, ''));
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.recovery_pin;
                      return next;
                    });
                  }}
                  placeholder={t('registration.recoveryPinPlaceholder')}
                  aria-invalid={Boolean(fieldErrors.recovery_pin)}
                  aria-describedby={fieldErrors.recovery_pin ? 'reg-pin-err' : undefined}
                  className="w-full sm:max-w-xs min-h-[44px] border border-[#C9A24D] bg-white px-3.5 py-2 text-sm tracking-widest text-[#302018]"
                />
                <p className="text-xs text-[#5C463B]">{t('registration.recoveryPinHelp')}</p>
                {fieldErrors.recovery_pin && (
                  <p id="reg-pin-err" role="alert" className="text-xs text-red-700 font-medium">
                    {t(`registrationValidation.${fieldErrors.recovery_pin}`)}
                  </p>
                )}
              </div>

              {/* Privacy & Guidelines Consent */}
              <div className="border border-[#C9A24D]/45 bg-[#F6EBDA]/55 p-4 space-y-1.5">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    id="reg-consent"
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => {
                      setConsentAccepted(e.target.checked);
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.consent_accepted;
                        return next;
                      });
                    }}
                    aria-invalid={Boolean(fieldErrors.consent_accepted)}
                    aria-describedby={fieldErrors.consent_accepted ? 'reg-consent-err' : undefined}
                    className="mt-1 h-4 w-4 accent-[#650E1B]"
                  />
                  <span className="text-xs sm:text-sm text-[#302018] leading-relaxed">
                    {t('registration.consentLabel')}
                  </span>
                </label>
                {fieldErrors.consent_accepted && (
                  <p id="reg-consent-err" role="alert" className="text-xs text-red-700 font-medium pl-7">
                    {t(`registrationValidation.${fieldErrors.consent_accepted}`)}
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#650E1B] px-7 py-3 text-sm sm:text-base font-semibold text-[#FFF8ED] border border-[#C9A24D]/75 hover:bg-[#440710] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
                  <span>
                    {submitting ? t('registration.submittingBtn') : t('registration.submitBtn')}
                  </span>
                </button>

                <Link
                  to="/pass"
                  className="text-xs sm:text-sm font-medium text-[#650E1B] hover:text-[#B44B09] underline underline-offset-4"
                >
                  {t('registration.recoverExistingLink')}
                </Link>
              </div>
            </form>
          )}
        </div>
      </main>

      <Footer />
      <RegistrationModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};
