import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  FlaskConical,
  KeyRound,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { TempleCornerOrnament } from './SacredMotifs';
import {
  isSensitiveFieldDefinition,
  validateRegistrationFormClient,
} from '../lib/validation';
import {
  saveActivePassToSession,
  submitPublicRegistration,
} from '../services/publicEventService';
import type {
  DigitalPassPayload,
  EventEdition,
  RegistrationFieldConfig,
} from '../types/database';
import type { SupportedLanguage } from '../types/padayatra';

interface RegistrationFormBodyProps {
  event: EventEdition;
  fields: RegistrationFieldConfig[];
  sandboxMode?: boolean;
  previewOnly?: boolean;
  accessToken?: string;
  onSuccess: (pass: DigitalPassPayload) => void;
}

export const RegistrationFormBody: React.FC<RegistrationFormBodyProps> = ({
  event,
  fields,
  sandboxMode = false,
  previewOnly = false,
  accessToken,
  onSuccess,
}) => {
  const { t, i18n } = useTranslation();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';

  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [guardianName, setGuardianName] = useState('');
  const [guardianMobile, setGuardianMobile] = useState('');
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [recoveryPin, setRecoveryPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitErrorCode, setSubmitErrorCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Synchronize default fields cleanly when fields schema updates
  useEffect(() => {
    setFieldErrors({});
  }, [fields]);

  const activeFields = useMemo(
    () =>
      fields.filter(
        (f) => f.is_enabled && !isSensitiveFieldDefinition(f.field_key, f.label_mr, f.label_en)
      ),
    [fields]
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

  const handleFillSampleData = () => {
    if (!sandboxMode) return;
    // Generate fictional synthetic data (never real devotee details)
    const randSuffix = String(Math.floor(10000 + Math.random() * 89999));
    const syntheticMobile = `99999${randSuffix}`;
    const sampleValues: Record<string, string | boolean> = {};

    for (const f of activeFields) {
      if (f.field_key === 'full_name') {
        sampleValues[f.field_key] =
          lang === 'mr' ? `चाचणी भक्त #${randSuffix.slice(0, 3)}` : `Test Devotee #${randSuffix.slice(0, 3)}`;
      } else if (f.field_key === 'gender') {
        sampleValues[f.field_key] = f.options?.[0]?.value ?? 'male';
      } else if (f.field_key === 'age') {
        sampleValues[f.field_key] = '28';
      } else if (f.field_key === 'mobile_number') {
        sampleValues[f.field_key] = syntheticMobile;
      } else if (f.field_key === 'address') {
        sampleValues[f.field_key] =
          lang === 'mr'
            ? 'चाचणी निवास, सेक्टर ५ सँडबॉक्स, ऐरोली, नवी मुंबई'
            : 'Sample Test Sector 5, Sandbox Airoli, Navi Mumbai';
      } else if (f.field_type === 'select' || f.field_type === 'radio') {
        sampleValues[f.field_key] = f.options?.[0]?.value ?? '';
      } else if (f.field_type === 'checkbox') {
        sampleValues[f.field_key] = true;
      } else if (f.field_type === 'email') {
        sampleValues[f.field_key] = `sandbox.test.${randSuffix}@example.invalid`;
      } else if (f.field_type === 'tel') {
        sampleValues[f.field_key] = syntheticMobile;
      } else if (f.field_type === 'number') {
        sampleValues[f.field_key] = String(f.validation_rules?.min ?? 25);
      } else {
        sampleValues[f.field_key] = 'Synthetic Sandbox Entry';
      }
    }

    setValues(sampleValues);
    setGuardianName('');
    setGuardianMobile('');
    setGuardianConsent(false);
    setRecoveryPin('4825');
    setConsentAccepted(true);
    setFieldErrors({});
    setSubmitErrorCode(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewOnly) return;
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
        eventId: event.id,
        values,
        guardianName: isMinor ? guardianName : undefined,
        guardianMobile: isMinor ? guardianMobile : undefined,
        guardianConsent: isMinor ? guardianConsent : false,
        recoveryPin,
        consentAccepted,
        language: lang,
        honeypot,
        sandboxMode,
        accessToken,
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

      if (!sandboxMode) {
        saveActivePassToSession(result.data.pass);
      }
      onSuccess(result.data.pass);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      noValidate
      className="relative border border-[#D4AF37]/60 bg-[#FAF0D7]/60 p-6 shadow-sm sm:p-9"
    >
      <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-8 w-8 text-[#D4AF37]/80" />
      <TempleCornerOrnament className="pointer-events-none absolute top-2 right-2 h-8 w-8 rotate-90 text-[#D4AF37]/80" />

      {sandboxMode && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-2 border-amber-500 bg-amber-50 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-950 sm:text-sm">
            <FlaskConical className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span className="devanagari-safe">{t('admin.sandbox.testBanner')}</span>
          </div>
          {!previewOnly && (
            <button
              type="button"
              onClick={handleFillSampleData}
              className="inline-flex min-h-[36px] items-center gap-1.5 border border-amber-700 bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-950 hover:bg-amber-200 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('admin.sandbox.fillSampleBtn')}</span>
            </button>
          )}
        </div>
      )}

      {/* Privacy Assurance Header */}
      <div className="mb-6 flex items-start gap-3 border border-[#D4AF37]/40 bg-[#FFF5DF] px-4 py-3 text-xs text-[#450609]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#9E3E00]" aria-hidden="true" />
        <span className="devanagari-safe">{t('registration.privacyNote')}</span>
      </div>

      {/* Dynamic Fields */}
      <div className="space-y-5">
        {activeFields.map((field) => {
          const id = `reg-field-${field.field_key}`;
          const label = lang === 'mr' ? field.label_mr : field.label_en;
          const placeholder = (lang === 'mr' ? field.placeholder_mr : field.placeholder_en) ?? '';
          const errMsg = resolveErrorText(fieldErrors[field.field_key]);
          const value = values[field.field_key];

          return (
            <div key={field.field_key}>
              {field.field_type === 'checkbox' ? (
                <label
                  htmlFor={id}
                  className="flex cursor-pointer items-start gap-3 border border-[#D4AF37]/40 bg-[#FFF5DF] p-3.5"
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
                  {field.field_type === 'radio' ? (
                    <span
                      id={`${id}-label`}
                      className="mb-2 block devanagari-safe text-sm font-semibold text-[#450609]"
                    >
                      {label}{' '}
                      {field.is_required && (
                        <span className="text-xs font-bold text-[#9E3E00]">
                          * ({t('registration.requiredMark')})
                        </span>
                      )}
                    </span>
                  ) : (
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
                  )}

                  {field.field_type === 'radio' ? (
                    <div
                      role="radiogroup"
                      aria-labelledby={`${id}-label`}
                      aria-invalid={Boolean(errMsg)}
                      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                    >
                      {(Array.isArray(field.options) ? field.options : []).map((opt) => {
                        const optId = `${id}-${opt.value}`;
                        const selected = value === opt.value;
                        return (
                          <label
                            key={opt.value}
                            htmlFor={optId}
                            className={`flex min-h-[44px] cursor-pointer items-center gap-3 border px-4 py-2.5 text-sm font-medium transition-colors ${
                              selected
                                ? 'border-[#450609] bg-[#450609] text-[#FFF5DF]'
                                : 'border-[#D4AF37]/70 bg-[#FFF5DF] text-[#160B07] hover:border-[#450609]'
                            }`}
                          >
                            <input
                              id={optId}
                              name={id}
                              type="radio"
                              value={opt.value}
                              checked={selected}
                              onChange={() => setFieldValue(field.field_key, opt.value)}
                              className="h-4 w-4 accent-[#F58220]"
                            />
                            <span className="devanagari-safe">
                              {lang === 'mr' ? opt.label_mr : opt.label_en}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  ) : field.field_type === 'select' ? (
                    <select
                      id={id}
                      value={typeof value === 'string' ? value : ''}
                      onChange={(e) => setFieldValue(field.field_key, e.target.value)}
                      aria-invalid={Boolean(errMsg)}
                      className="w-full min-h-[44px] border border-[#D4AF37]/70 bg-[#FFF5DF] px-3.5 py-2.5 text-sm text-[#160B07] focus:border-[#450609] focus:outline-none"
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
                      className="w-full border border-[#D4AF37]/70 bg-[#FFF5DF] px-3.5 py-2.5 text-sm text-[#160B07] focus:border-[#450609] focus:outline-none"
                    />
                  ) : (
                    <input
                      id={id}
                      name={field.field_key}
                      type={field.field_type}
                      autoComplete={
                        field.field_key === 'full_name'
                          ? 'name'
                          : field.field_key === 'mobile_number'
                            ? 'tel-national'
                            : field.field_key === 'email'
                              ? 'email'
                              : field.field_key === 'address'
                                ? 'street-address'
                                : 'off'
                      }
                      data-lpignore="true"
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
                      className="w-full min-h-[44px] border border-[#D4AF37]/70 bg-[#FFF5DF] px-3.5 py-2.5 text-sm text-[#160B07] focus:border-[#450609] focus:outline-none"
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

      {/* Minor Guardian Consent Section (Dynamic when age < 18) */}
      {isMinor && (
        <div className="mt-6 border-2 border-[#F58220]/70 bg-[#FFF5DF] p-5">
          <h2 className="flex items-center gap-2 font-display devanagari-safe text-base font-bold text-[#450609]">
            <UserCheck className="h-4 w-4 text-[#9E3E00]" aria-hidden="true" />
            <span>{t('registration.minorSectionTitle')}</span>
          </h2>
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
                className="w-full min-h-[44px] border border-[#D4AF37]/70 bg-[#FAF0D7]/50 px-3.5 py-2.5 text-sm text-[#160B07] focus:border-[#450609] focus:outline-none"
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
                className="w-full min-h-[44px] border border-[#D4AF37]/70 bg-[#FAF0D7]/50 px-3.5 py-2.5 text-sm text-[#160B07] focus:border-[#450609] focus:outline-none"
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

      {/* Recovery PIN (uses text + CSS disc mask & one-time-code to stop password managers autofilling login email into full_name) */}
      <div className="mt-6 border-t border-[#D4AF37]/30 pt-6">
        <label
          htmlFor="reg-recovery-pin"
          className="mb-1.5 flex items-center gap-2 devanagari-safe text-sm font-semibold text-[#450609]"
        >
          <KeyRound className="h-4 w-4 text-[#9E3E00]" aria-hidden="true" />
          <span>{t('registration.recoveryPinLabel')} *</span>
        </label>
        <div className="relative w-full max-w-xs">
          <input
            id="reg-recovery-pin"
            name="padayatra_recovery_pin"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            data-lpignore="true"
            data-1p-ignore="true"
            data-form-type="other"
            maxLength={6}
            value={recoveryPin}
            onChange={(e) => {
              setRecoveryPin(e.target.value.replace(/\D/g, '').slice(0, 6));
              clearError('recovery_pin');
            }}
            placeholder={t('registration.recoveryPinPlaceholder')}
            aria-invalid={Boolean(fieldErrors.recovery_pin)}
            style={
              !showPin
                ? ({ WebkitTextSecurity: 'disc' } as React.CSSProperties)
                : undefined
            }
            className="w-full min-h-[44px] border border-[#D4AF37]/70 bg-[#FFF5DF] pl-3.5 pr-11 py-2.5 text-sm tracking-widest text-[#160B07] focus:border-[#450609] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPin((prev) => !prev)}
            aria-label={showPin ? t('admin.common.hide') : t('admin.common.show')}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#650E1B] hover:text-[#9E3E00] cursor-pointer"
          >
            {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <p className="mt-1 devanagari-safe text-xs text-[#650E1B]">
          {t('registration.recoveryPinHelp')}
        </p>
        {fieldErrors.recovery_pin && (
          <p role="alert" className="mt-1 text-xs font-medium text-red-800">
            {resolveErrorText(fieldErrors.recovery_pin)}
          </p>
        )}
      </div>

      {/* Privacy & Terms Consent */}
      <div className="mt-6">
        <label
          htmlFor="reg-privacy-consent"
          className="flex cursor-pointer items-start gap-3 border border-[#D4AF37]/45 bg-[#FFF5DF] p-4"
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
            {submitErrorCode === 'DUPLICATE_REGISTRATION' && !sandboxMode && (
              <Link to="/pass" className="mt-1 inline-block font-semibold text-[#450609] underline">
                {t('hero.passCta')}
              </Link>
            )}
          </div>
        </div>
      )}

      {!previewOnly && (
        <div className="mt-8 space-y-3 text-center">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 border border-[#D4AF37] bg-[#450609] px-6 py-3 text-sm font-bold text-[#FFF5DF] transition-colors hover:bg-[#650E1B] disabled:opacity-60 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4 text-[#F58220]" aria-hidden="true" />
            <span>
              {submitting
                ? t('registration.submittingBtn')
                : sandboxMode
                ? t('admin.sandbox.submitTestBtn')
                : t('registration.submitBtn')}
            </span>
          </button>

          {!sandboxMode && (
            <Link
              to="/pass"
              className="inline-block py-1 text-xs font-medium text-[#650E1B] underline underline-offset-4 hover:text-[#9E3E00]"
            >
              {t('registration.recoverExistingLink')}
            </Link>
          )}
        </div>
      )}
    </form>
  );
};
