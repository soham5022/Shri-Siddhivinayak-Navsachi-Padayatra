import type { RegistrationFieldConfig } from '../types/database';

const SENSITIVE_KEY_PATTERN =
  /(aadhaar|aadhar|uidai|pan_card|pancard|passport|ssn|bank_account|credit_card|debit_card)/i;

const SENSITIVE_LABEL_PATTERN = /(aadhaar|aadhar|uidai|आधार क्रमांक|आधार कार्ड)/i;

const MOBILE_REGEX = /^[6-9][0-9]{9}$/;
const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PIN_REGEX = /^[0-9]{4,6}$/;

export function normalizeIndianMobile(raw: string): string {
  let digits = raw.replace(/[\s\-()]/g, '');
  if (digits.startsWith('+91')) digits = digits.slice(3);
  else if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1);
  return digits.trim();
}

export function isValidIndianMobile(raw: string): boolean {
  return MOBILE_REGEX.test(normalizeIndianMobile(raw));
}

export function isValidEmail(raw: string): boolean {
  return EMAIL_REGEX.test(raw.trim());
}

export function isValidRecoveryPin(raw: string): boolean {
  return PIN_REGEX.test(raw.trim());
}

export function isSensitiveFieldDefinition(key: string, labelMr = '', labelEn = ''): boolean {
  return (
    SENSITIVE_KEY_PATTERN.test(key) ||
    SENSITIVE_LABEL_PATTERN.test(labelEn) ||
    SENSITIVE_LABEL_PATTERN.test(labelMr)
  );
}

export function isValidParticipantFullName(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.includes('@') || EMAIL_REGEX.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return false;
  return true;
}

export interface FieldValidationError {
  field: string;
  code:
    | 'FIELD_REQUIRED'
    | 'INVALID_FULL_NAME'
    | 'INVALID_MOBILE'
    | 'INVALID_EMAIL'
    | 'INVALID_NUMBER'
    | 'NUMBER_TOO_SMALL'
    | 'NUMBER_TOO_LARGE'
    | 'TOO_SHORT'
    | 'TOO_LONG'
    | 'PATTERN_MISMATCH'
    | 'INVALID_OPTION'
    | 'INVALID_PIN'
    | 'CONSENT_REQUIRED'
    | 'GUARDIAN_NAME_REQUIRED'
    | 'GUARDIAN_MOBILE_INVALID'
    | 'GUARDIAN_CONSENT_REQUIRED';
}

export interface ClientGuardianInput {
  guardianName: string;
  guardianMobile: string;
  guardianConsent: boolean;
}

export function validateRegistrationFormClient(
  fields: RegistrationFieldConfig[],
  values: Record<string, string | boolean>,
  recoveryPin: string,
  consentAccepted: boolean,
  guardian?: ClientGuardianInput
): Record<string, FieldValidationError['code']> {
  const errors: Record<string, FieldValidationError['code']> = {};

  for (const field of fields) {
    if (!field.is_enabled) continue;
    if (isSensitiveFieldDefinition(field.field_key, field.label_mr, field.label_en)) continue;

    const raw = values[field.field_key];
    let str =
      field.field_type === 'checkbox'
        ? raw === true || raw === 'true'
          ? 'true'
          : ''
        : typeof raw === 'string'
        ? raw.trim()
        : '';

    if (field.field_type === 'tel' || field.field_key === 'mobile_number' || field.field_key === 'emergency_contact') {
      if (str) {
        str = normalizeIndianMobile(str);
      }
    }

    if (field.is_required && !str) {
      errors[field.field_key] = 'FIELD_REQUIRED';
      continue;
    }

    if (!str) continue;

    if (field.field_type === 'tel' || field.field_key === 'mobile_number' || field.field_key === 'emergency_contact') {
      if (!MOBILE_REGEX.test(str)) {
        errors[field.field_key] = 'INVALID_MOBILE';
        continue;
      }
    }

    if (field.field_type === 'email' || field.field_key === 'email') {
      if (!EMAIL_REGEX.test(str)) {
        errors[field.field_key] = 'INVALID_EMAIL';
        continue;
      }
    }

    if (field.field_type === 'number') {
      const n = Number(str);
      if (Number.isNaN(n)) {
        errors[field.field_key] = 'INVALID_NUMBER';
        continue;
      }
      if (typeof field.validation_rules?.min === 'number' && n < field.validation_rules.min) {
        errors[field.field_key] = 'NUMBER_TOO_SMALL';
        continue;
      }
      if (typeof field.validation_rules?.max === 'number' && n > field.validation_rules.max) {
        errors[field.field_key] = 'NUMBER_TOO_LARGE';
        continue;
      }
    }

    if ((field.field_type === 'select' || field.field_type === 'radio') && field.options.length > 0) {
      if (!field.options.some((o) => o.value === str)) {
        errors[field.field_key] = 'INVALID_OPTION';
        continue;
      }
    }

    const minLen = field.validation_rules?.minLength;
    const maxLen = field.validation_rules?.maxLength ?? 500;
    if (typeof minLen === 'number' && str.length < minLen) {
      errors[field.field_key] = 'TOO_SHORT';
      continue;
    }
    if (str.length > maxLen) {
      errors[field.field_key] = 'TOO_LONG';
      continue;
    }

    if (field.field_key === 'full_name' && !isValidParticipantFullName(str)) {
      errors[field.field_key] = 'INVALID_FULL_NAME';
      continue;
    }

    if (field.validation_rules?.pattern) {
      try {
        const re = new RegExp(field.validation_rules.pattern);
        if (!re.test(str)) {
          errors[field.field_key] = 'PATTERN_MISMATCH';
        }
      } catch {
        // Ignore invalid custom pattern
      }
    }
  }

  if (guardian && typeof values.age === 'string' && values.age.trim() !== '') {
    const parsedAge = Number(values.age.trim());
    if (!Number.isNaN(parsedAge) && parsedAge < 18) {
      if (!guardian.guardianName.trim() || guardian.guardianName.trim().length < 2) {
        errors.guardian_name = 'GUARDIAN_NAME_REQUIRED';
      }
      if (!isValidIndianMobile(guardian.guardianMobile)) {
        errors.guardian_mobile = 'GUARDIAN_MOBILE_INVALID';
      }
      if (!guardian.guardianConsent) {
        errors.guardian_consent = 'GUARDIAN_CONSENT_REQUIRED';
      }
    }
  }

  if (!isValidRecoveryPin(recoveryPin)) {
    errors.recovery_pin = 'INVALID_PIN';
  }

  if (!consentAccepted) {
    errors.consent_accepted = 'CONSENT_REQUIRED';
  }

  return errors;
}
