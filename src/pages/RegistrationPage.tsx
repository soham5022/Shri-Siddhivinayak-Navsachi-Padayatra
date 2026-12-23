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
  UserCheck,
  WifiOff,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { RegistrationModal } from '../components/RegistrationModal';
import {
  SacredDivider,
  TempleCornerOrnament,
  TwentyOneEditionCrest,
} from '../components/SacredMotifs';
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
  const [guardianName, setGuardianName] = useState('');
  const [guardianMobile, setGuardianMobile] = useState('');
  const [guardianConsent, setGuardianConsent] = useState(false);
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

  const isMinor = useMemo(() => {
    const ageVal = values.age;
    if (typeof ageVal === 'string' && ageVal.trim() !== '') {
      const numeric = Number(ageVal);
      if (Number.isFinite(numeric) && numeric >= 0 && numeric < 18) {
        return true;
      }
    }
    return values.age_group === 'Under 18';
  }, [values.age, values.age_group]);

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

  const clearError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const resolveErrorText = (code?: string) => {
    if (!code) return null;
    const key = `registrationValidation.${code}`;
    const translated = t(key);
    return translated === key ? t('registrationValidation.submitError') : translated;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitErrorCode(null);

    const validationErrors = validateRegistrationFormClient(
      activeFields,
      values,
      recoveryPin,
      consentAccepted,
      isMinor
        ? {
            guardianName,
            guardianMobile,
            guardianConsent,
          }
        : undefined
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
        guardianName: isMinor ? guardianName : undefined,
        guardianMobile: isMinor ? guardianMobile : undefined,
        guardianConsent: isMinor ? guardianConsent : false,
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
          Array.isArray(
            (result.errorDetails as { errors?: Array<{ field: string; code: string }> }).errors
          )
        ) {
          const serverFieldErrs: Record<string, string> = {};
          for (const item of (
            result.errorDetails as { errors: Array<{ field: string; code: string }> }
          ).errors) {
            serverFieldErrs[item.field] = item.code;
          }
          setFieldErrors(serverFieldErrs);
        } else {
          setSubmitErrorCode(result.errorCode ?? 'submitError');
        }
        return;
      }

      saveActivePassToSession(result.data.pass);
      navigate(`/pass/${result.data.pass.registrationCode}`, {
        state: { justRegistered: true },
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF5DF] text-[#160B07]">
      <Navbar onOpenRegistrationNotice={() => setModalOpen(true)} />

      <main className="temple-paper-surface flex-1 pt-24 pb-16 sm:pt-28 sm:pb-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-8">
          {/* Sacred Invitation Masthead with 21st Edition Emblem */}
          <div className="mb-10 text-center">
            <TwentyOneEditionCrest className="mx-auto mb-4 h-24 w-24" lang={lang} />
            <span className="mb-2 inline-block text-xs font-bold uppercase tracking-[0.2em] text-[#9E3E00]">
              {t('hero.badge', { year: eventYear })}
            </span>
            <h1 className="font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl">
              {t('registration.formTitle')}
            </h1>
            <SacredDivider className="mx-auto my-4 w-36 text-[#D4AF37]" />
            <p className="mx-auto max-w-xl devanagari-safe text-sm text-[#160B07]/85 sm:text-base">
              {t('registration.formSubtitle')}
            </p>
          </div>

          {!isOnline && (
            <div
              role="alert"
              className="mb-6 flex items-center gap-2 border border-amber-500 bg-amber-50 px-4 py-3 text-sm text-amber-950"
            >
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('common.offlineBanner')}</span>
            </div>
          )}

          {loading ? (
            <div className="border border-[#D4AF37]/50 bg-[#FAF0D7]/70 p-8 text-center text-sm text-[#650E1B]">
              {t('common.loading')}
            </div>
          ) : regStatus !== 'open' ? (
            <div className="temple-ornamental-frame relative bg-[#FFF5DF] p-8 text-center shadow-sm sm:p-11">
              <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-8 w-8 text-[#D4AF37]" />
              <TempleCornerOrnament className="pointer-events-none absolute bottom-2 right-2 h-8 w-8 rotate-180 text-[#D4AF37]" />
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37] bg-[#FAF0D7] text-[#450609]">
                {regStatus === 'closed' ? (
                  <Lock className="h-6 w-6" />
                ) : (
                  <CalendarClock className="h-6 w-6 text-[#9E3E00]" />
                )}
              </div>
              <h2 className="mb-3 font-display devanagari-safe text-2xl font-bold text-[#450609]">
                {regStatus === 'closed'
                  ? t('registration.closedTitle')
                  : t('registration.modalTitle')}
              </h2>
              <p className="mx-auto mb-6 max-w-xl devanagari-safe text-sm leading-relaxed text-[#160B07]/85 sm:text-base">
                {regStatus === 'closed'
                  ? t('registration.closedBody')
                  : t('registration.modalBody')}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {regStatus === 'closed' && (
                  <Link
                    to="/pass"
                    className="inline-flex min-h-[44px] items-center gap-2 bg-[#F58220] px-6 py-2.5 text-sm font-bold text-[#160B07] hover:bg-[#ff9438]"
                  >
                    <QrCode className="h-4 w-4" aria-hidden="true" />
                    <span>{t('hero.passCta')}</span>
                  </Link>
                )}
                <Link
                  to="/"
                  className="inline-flex min-h-[44px] items-center border border-[#D4AF37] bg-[#450609] px-6 py-2.5 text-sm font-semibold text-[#FFF5DF] hover:bg-[#650E1B]"
                >
                  {t('common.backToHome')}
                </Link>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => void handleSubmit(e)}
              noValidate
              className="temple-ornamental-frame relative bg-[#FAF0D7]/55 p-6 shadow-sm sm:p-10"
            >
              <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-8 w-8 text-[#D4AF37]/80" />
              <TempleCornerOrnament className="pointer-events-none absolute top-2 right-2 h-8 w-8 rotate-90 text-[#D4AF37]/80" />

              {/* Privacy Assurance Header */}
              <div className="mb-8 flex items-start gap-3 border-l-4 border-[#450609] bg-[#FFF5DF] px-4 py-3.5 text-xs text-[#450609]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#9E3E00]" aria-hidden="true" />
                <span className="devanagari-safe leading-relaxed">
                  {t('registration.privacyNote')}
                </span>
              </div>

              {/* Part 1: Devotee Information */}
              <div>
                <h2 className="mb-5 border-b border-[#D4AF37]/40 pb-2 font-display devanagari-safe text-lg font-bold text-[#450609]">
                  {t('registration.step1Title')}
                </h2>

                <div className="space-y-5">
                  {activeFields.map((field) => {
                    const id = `reg-field-${field.field_key}`;
                    const label = lang === 'mr' ? field.label_mr : field.label_en;
                    const placeholder =
                      (lang === 'mr' ? field.placeholder_mr : field.placeholder_en) ?? '';
                    const errMsg = resolveErrorText(fieldErrors[field.field_key]);
                    const value = values[field.field_key];

                    return (
                      <div key={field.field_key}>
                        {field.field_type === 'checkbox' ? (
                          <label
                            htmlFor={id}
                            className="flex cursor-pointer items-start gap-3 border border-[#D4AF37]/45 bg-[#FFF5DF] p-4"
                          >
                            <input
                              id={id}
                              type="checkbox"
                              checked={Boolean(value)}
                              onChange={(e) => setFieldValue(field.field_key, e.target.checked)}
                              aria-invalid={Boolean(errMsg)}
                              className="mt-1 h-4 w-4 accent-[#450609]"
                            />
                            <span className="devanagari-safe text-sm font-medium text-[#160B07]">
                              {label}{' '}
                              {field.is_required && (
                                <span className="text-xs font-bold text-[#9E3E00]">
                                  ({t('registration.requiredMark')})
                                </span>
                              )}
                            </span>
                          </label>
                        ) : (
                          <>
                            <label
                              htmlFor={id}
                              className="mb-1.5 block devanagari-safe text-sm font-semibold text-[#450609]"
                            >
                              {label}{' '}
                              {field.is_required && (
                                <span className="text-xs font-bold text-[#9E3E00]">
                                  * ({t('registration.requiredMark')})
                                </span>
                              )}
                            </label>

                            {field.field_type === 'select' ? (
                              <select
                                id={id}
                                value={typeof value === 'string' ? value : ''}
                                onChange={(e) => setFieldValue(field.field_key, e.target.value)}
                                aria-invalid={Boolean(errMsg)}
                                className="min-h-[48px] w-full border border-[#D4AF37]/75 bg-[#FFF5DF] px-4 py-2.5 text-base text-[#160B07] focus:border-[#450609] focus:outline-none sm:text-sm"
                              >
                                <option value="">{placeholder || '-- Select --'}</option>
                                {(Array.isArray(field.options) ? field.options : []).map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {lang === 'mr' ? opt.label_mr : opt.label_en}
                                  </option>
                                ))}
                              </select>
                            ) : field.field_type === 'textarea' ? (
                              <textarea
                                id={id}
                                rows={3}
                                value={typeof value === 'string' ? value : ''}
                                onChange={(e) => setFieldValue(field.field_key, e.target.value)}
                                placeholder={placeholder}
                                aria-invalid={Boolean(errMsg)}
                                className="w-full border border-[#D4AF37]/75 bg-[#FFF5DF] px-4 py-3 text-base text-[#160B07] focus:border-[#450609] focus:outline-none sm:text-sm"
                              />
                            ) : (
                              <input
                                id={id}
                                type={field.field_type}
                                inputMode={
                                  field.field_type === 'tel' || field.field_type === 'number'
                                    ? 'numeric'
                                    : undefined
                                }
                                min={field.validation_rules?.min}
                                max={field.validation_rules?.max}
                                minLength={field.validation_rules?.minLength}
                                maxLength={field.validation_rules?.maxLength}
                                value={typeof value === 'string' ? value : ''}
                                onChange={(e) => setFieldValue(field.field_key, e.target.value)}
                                placeholder={placeholder}
                                aria-invalid={Boolean(errMsg)}
                                className="min-h-[48px] w-full border border-[#D4AF37]/75 bg-[#FFF5DF] px-4 py-2.5 text-base text-[#160B07] focus:border-[#450609] focus:outline-none sm:text-sm"
                              />
                            )}
                          </>
                        )}

                        {errMsg && (
                          <p
                            role="alert"
                            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-800"
                          >
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{errMsg}</span>
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Part 2: Security PIN & Minor Guardian Details */}
              <div className="mt-9">
                <h2 className="mb-5 border-b border-[#D4AF37]/40 pb-2 font-display devanagari-safe text-lg font-bold text-[#450609]">
                  {t('registration.step2Title')}
                </h2>

                {isMinor && (
                  <div className="mb-6 border-2 border-[#F58220]/70 bg-[#FFF5DF] p-5">
                    <h3 className="flex items-center gap-2 font-display devanagari-safe text-base font-bold text-[#450609]">
                      <UserCheck className="h-4 w-4 text-[#9E3E00]" aria-hidden="true" />
                      <span>{t('registration.minorSectionTitle')}</span>
                    </h3>
                    <p className="mt-1 devanagari-safe text-xs text-[#650E1B]">
                      {t('registration.minorSectionNote')}
                    </p>

                    <div className="mt-4 space-y-4">
                      <div>
                        <label
                          htmlFor="reg-guardian-name"
                          className="mb-1.5 block devanagari-safe text-sm font-semibold text-[#450609]"
                        >
                          {t('registration.guardianNameLabel')}{' '}
                          <span className="text-xs font-bold text-[#9E3E00]">*</span>
                        </label>
                        <input
                          id="reg-guardian-name"
                          type="text"
                          value={guardianName}
                          onChange={(e) => {
                            setGuardianName(e.target.value);
                            clearError('guardian_name');
                          }}
                          placeholder={t('registration.guardianNamePlaceholder')}
                          aria-invalid={Boolean(fieldErrors.guardian_name)}
                          className="min-h-[48px] w-full border border-[#D4AF37]/75 bg-[#FAF0D7]/50 px-4 py-2.5 text-base text-[#160B07] focus:border-[#450609] focus:outline-none sm:text-sm"
                        />
                        {fieldErrors.guardian_name && (
                          <p role="alert" className="mt-1 text-xs font-medium text-red-800">
                            {resolveErrorText(fieldErrors.guardian_name)}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="reg-guardian-mobile"
                          className="mb-1.5 block devanagari-safe text-sm font-semibold text-[#450609]"
                        >
                          {t('registration.guardianMobileLabel')}{' '}
                          <span className="text-xs font-bold text-[#9E3E00]">*</span>
                        </label>
                        <input
                          id="reg-guardian-mobile"
                          type="tel"
                          inputMode="numeric"
                          maxLength={13}
                          value={guardianMobile}
                          onChange={(e) => {
                            setGuardianMobile(e.target.value);
                            clearError('guardian_mobile');
                          }}
                          placeholder={t('registration.guardianMobilePlaceholder')}
                          aria-invalid={Boolean(fieldErrors.guardian_mobile)}
                          className="min-h-[48px] w-full border border-[#D4AF37]/75 bg-[#FAF0D7]/50 px-4 py-2.5 text-base text-[#160B07] focus:border-[#450609] focus:outline-none sm:text-sm"
                        />
                        {fieldErrors.guardian_mobile && (
                          <p role="alert" className="mt-1 text-xs font-medium text-red-800">
                            {resolveErrorText(fieldErrors.guardian_mobile)}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="reg-guardian-consent"
                          className="flex cursor-pointer items-start gap-3"
                        >
                          <input
                            id="reg-guardian-consent"
                            type="checkbox"
                            checked={guardianConsent}
                            onChange={(e) => {
                              setGuardianConsent(e.target.checked);
                              clearError('guardian_consent');
                            }}
                            className="mt-1 h-4 w-4 accent-[#450609]"
                          />
                          <span className="devanagari-safe text-xs font-medium leading-relaxed text-[#160B07]">
                            {t('registration.guardianConsentLabel')}
                          </span>
                        </label>
                        {fieldErrors.guardian_consent && (
                          <p role="alert" className="mt-1 text-xs font-medium text-red-800">
                            {resolveErrorText(fieldErrors.guardian_consent)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="reg-recovery-pin"
                    className="mb-1.5 flex items-center gap-2 devanagari-safe text-sm font-semibold text-[#450609]"
                  >
                    <KeyRound className="h-4 w-4 text-[#9E3E00]" aria-hidden="true" />
                    <span>{t('registration.recoveryPinLabel')} *</span>
                  </label>
                  <input
                    id="reg-recovery-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={recoveryPin}
                    onChange={(e) => {
                      setRecoveryPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                      clearError('recovery_pin');
                    }}
                    placeholder={t('registration.recoveryPinPlaceholder')}
                    aria-invalid={Boolean(fieldErrors.recovery_pin)}
                    className="min-h-[48px] w-full max-w-xs border border-[#D4AF37]/75 bg-[#FFF5DF] px-4 py-2.5 text-base tracking-widest text-[#160B07] focus:border-[#450609] focus:outline-none sm:text-sm"
                  />
                  <p className="mt-1.5 devanagari-safe text-xs text-[#650E1B]">
                    {t('registration.recoveryPinHelp')}
                  </p>
                  {fieldErrors.recovery_pin && (
                    <p role="alert" className="mt-1 text-xs font-medium text-red-800">
                      {resolveErrorText(fieldErrors.recovery_pin)}
                    </p>
                  )}
                </div>
              </div>

              {/* Part 3: Sacred Consent & Submit */}
              <div className="mt-9">
                <h2 className="mb-4 border-b border-[#D4AF37]/40 pb-2 font-display devanagari-safe text-lg font-bold text-[#450609]">
                  {t('registration.step3Title')}
                </h2>

                <label
                  htmlFor="reg-privacy-consent"
                  className="flex cursor-pointer items-start gap-3 border border-[#D4AF37]/55 bg-[#FFF5DF] p-4"
                >
                  <input
                    id="reg-privacy-consent"
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => {
                      setConsentAccepted(e.target.checked);
                      clearError('consent_accepted');
                    }}
                    aria-invalid={Boolean(fieldErrors.consent_accepted)}
                    className="mt-1 h-4 w-4 accent-[#450609]"
                  />
                  <span className="devanagari-safe text-xs leading-relaxed text-[#160B07] sm:text-sm">
                    {t('registration.consentLabel')}
                  </span>
                </label>
                {fieldErrors.consent_accepted && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-800">
                    {resolveErrorText(fieldErrors.consent_accepted)}
                  </p>
                )}
              </div>

              {/* Honeypot Anti-Bot Field */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="reg-website-hp">Website</label>
                <input
                  id="reg-website-hp"
                  name="website"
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
                  className="mt-6 flex items-start gap-2 border border-red-700/50 bg-red-50 px-4 py-3 text-sm text-red-900"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <p>{resolveErrorText(submitErrorCode)}</p>
                    {submitErrorCode === 'DUPLICATE_REGISTRATION' && (
                      <Link
                        to="/pass"
                        className="mt-1 inline-block font-semibold text-[#450609] underline"
                      >
                        {t('hero.passCta')}
                      </Link>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-8 space-y-3 text-center">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 border border-[#D4AF37] bg-[#450609] px-6 py-3.5 text-sm font-bold text-[#FFF5DF] transition-colors hover:bg-[#650E1B] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#F58220]" aria-hidden="true" />
                  <span>
                    {submitting ? t('registration.submittingBtn') : t('registration.submitBtn')}
                  </span>
                </button>

                <Link
                  to="/pass"
                  className="inline-block py-1 text-xs font-medium text-[#650E1B] underline underline-offset-4 hover:text-[#9E3E00]"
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
