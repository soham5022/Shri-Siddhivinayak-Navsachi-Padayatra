const SENSITIVE_KEY_PATTERN =
  /(aadhaar|aadhar|uidai|pan_card|pancard|passport|ssn|bank_account|credit_card|debit_card)/i;

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const MOBILE_REGEX = /^[6-9][0-9]{9}$/;
const PIN_REGEX = /^[0-9]{4,6}$/;

export interface FieldDefinition {
  id: string;
  field_key: string;
  field_type: 'text' | 'tel' | 'email' | 'number' | 'select' | 'radio' | 'textarea' | 'checkbox';
  label_mr: string;
  label_en: string;
  options: Array<{ value: string; label_mr: string; label_en: string }>;
  is_required: boolean;
  is_enabled: boolean;
  validation_rules: {
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
    pattern?: string;
  };
}

export interface GuardianInput {
  guardianName?: unknown;
  guardianMobile?: unknown;
  guardianConsent?: unknown;
}

export function normalizeIndianMobile(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let digits = raw.replace(/[\s\-()]/g, '');
  if (digits.startsWith('+91')) digits = digits.slice(3);
  else if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1);
  return digits.trim();
}

export function isValidIndianMobile(mobile: string): boolean {
  return MOBILE_REGEX.test(mobile);
}

export function isValidRecoveryPin(pin: unknown): pin is string {
  return typeof pin === 'string' && PIN_REGEX.test(pin.trim());
}

export function isSensitiveFieldKey(key: string): boolean {
  return SENSITIVE_KEY_PATTERN.test(key);
}

export function isValidParticipantFullName(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return false;
  if (trimmed.includes('@') || EMAIL_REGEX.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return false;
  return true;
}

export interface ValidationFailure {
  field: string;
  code: string;
}

function ageToBracket(age: number): string {
  if (age < 18) return 'under_18';
  if (age <= 35) return '18_35';
  if (age <= 55) return '36_55';
  return '56_plus';
}

export function validateRegistrationSubmission(
  fields: FieldDefinition[],
  values: Record<string, unknown>,
  recoveryPin: unknown,
  consentAccepted: unknown,
  guardian?: GuardianInput
): {
  valid: boolean;
  errors: ValidationFailure[];
  normalizedCore: {
    fullName: string;
    mobileNumber: string;
    email: string | null;
    locality: string | null;
    age: number | null;
    ageGroup: string | null;
    gender: string | null;
    address: string | null;
    emergencyContact: string | null;
    isMinor: boolean;
    guardianName: string | null;
    guardianMobile: string | null;
    guardianConsent: boolean;
  };
  cleanResponses: Array<{ fieldId: string; fieldKey: string; value: string }>;
} {
  const errors: ValidationFailure[] = [];
  const cleanResponses: Array<{ fieldId: string; fieldKey: string; value: string }> = [];

  for (const key of Object.keys(values)) {
    if (isSensitiveFieldKey(key)) {
      errors.push({ field: key, code: 'SENSITIVE_FIELD_DISALLOWED' });
    }
  }

  let fullName = '';
  let mobileNumber = '';
  let email: string | null = null;
  let locality: string | null = null;
  let age: number | null = null;
  let ageGroup: string | null = null;
  let gender: string | null = null;
  let address: string | null = null;
  let emergencyContact: string | null = null;

  for (const field of fields) {
    if (!field.is_enabled) continue;
    if (isSensitiveFieldKey(field.field_key)) continue;

    const rawVal = values[field.field_key];
    let strVal =
      field.field_type === 'checkbox'
        ? rawVal === true || rawVal === 'true'
          ? 'true'
          : ''
        : typeof rawVal === 'string'
        ? rawVal.trim()
        : typeof rawVal === 'number'
        ? String(rawVal)
        : '';

    if (field.field_key === 'mobile_number' || field.field_key === 'emergency_contact' || field.field_type === 'tel') {
      if (strVal) {
        strVal = normalizeIndianMobile(strVal);
      }
    }

    if (field.is_required && !strVal) {
      errors.push({ field: field.field_key, code: 'FIELD_REQUIRED' });
      continue;
    }

    if (!strVal) {
      continue;
    }

    if (field.field_type === 'tel' || field.field_key === 'mobile_number' || field.field_key === 'emergency_contact') {
      if (!isValidIndianMobile(strVal)) {
        errors.push({ field: field.field_key, code: 'INVALID_MOBILE' });
        continue;
      }
    }

    if (field.field_type === 'email' || field.field_key === 'email') {
      if (!EMAIL_REGEX.test(strVal)) {
        errors.push({ field: field.field_key, code: 'INVALID_EMAIL' });
        continue;
      }
      strVal = strVal.toLowerCase();
    }

    if (field.field_type === 'number') {
      const num = Number(strVal);
      if (Number.isNaN(num)) {
        errors.push({ field: field.field_key, code: 'INVALID_NUMBER' });
        continue;
      }
      if (typeof field.validation_rules?.min === 'number' && num < field.validation_rules.min) {
        errors.push({ field: field.field_key, code: 'NUMBER_TOO_SMALL' });
        continue;
      }
      if (typeof field.validation_rules?.max === 'number' && num > field.validation_rules.max) {
        errors.push({ field: field.field_key, code: 'NUMBER_TOO_LARGE' });
        continue;
      }
      if (field.field_key === 'age') {
        age = Math.floor(num);
        ageGroup = ageToBracket(age);
      }
    }

    if (
      (field.field_type === 'select' || field.field_type === 'radio') &&
      Array.isArray(field.options) &&
      field.options.length > 0
    ) {
      const allowed = field.options.some((opt) => opt.value === strVal);
      if (!allowed) {
        errors.push({ field: field.field_key, code: 'INVALID_OPTION' });
        continue;
      }
    }

    const minLen = field.validation_rules?.minLength;
    const maxLen = field.validation_rules?.maxLength ?? 500;
    if (typeof minLen === 'number' && strVal.length < minLen) {
      errors.push({ field: field.field_key, code: 'TOO_SHORT' });
      continue;
    }
    if (strVal.length > maxLen) {
      errors.push({ field: field.field_key, code: 'TOO_LONG' });
      continue;
    }

    if (field.field_key === 'full_name' && !isValidParticipantFullName(strVal)) {
      errors.push({ field: field.field_key, code: 'INVALID_FULL_NAME' });
      continue;
    }

    if (field.validation_rules?.pattern) {
      try {
        const re = new RegExp(field.validation_rules.pattern);
        if (!re.test(strVal)) {
          errors.push({ field: field.field_key, code: 'PATTERN_MISMATCH' });
          continue;
        }
      } catch {
        // Ignore malformed admin regex
      }
    }

    if (field.field_key === 'full_name') fullName = strVal;
    else if (field.field_key === 'mobile_number') mobileNumber = strVal;
    else if (field.field_key === 'email') email = strVal;
    else if (field.field_key === 'locality') locality = strVal;
    else if (field.field_key === 'age_group') ageGroup = strVal;
    else if (field.field_key === 'gender') gender = strVal;
    else if (field.field_key === 'address') {
      address = strVal;
      if (!locality) {
        locality = strVal.split(/[\r\n,]/)[0]?.trim().slice(0, 100) || null;
      }
    } else if (field.field_key === 'emergency_contact') emergencyContact = strVal;

    cleanResponses.push({
      fieldId: field.id,
      fieldKey: field.field_key,
      value: strVal,
    });
  }

  if (!fullName || fullName.length < 2) {
    if (!errors.some((e) => e.field === 'full_name')) {
      errors.push({ field: 'full_name', code: 'FIELD_REQUIRED' });
    }
  } else if (!isValidParticipantFullName(fullName)) {
    if (!errors.some((e) => e.field === 'full_name')) {
      errors.push({ field: 'full_name', code: 'INVALID_FULL_NAME' });
    }
  }
  if (!isValidIndianMobile(mobileNumber)) {
    if (!errors.some((e) => e.field === 'mobile_number')) {
      errors.push({ field: 'mobile_number', code: 'INVALID_MOBILE' });
    }
  }

  const isMinor = age !== null && age < 18;
  let guardianName: string | null = null;
  let guardianMobile: string | null = null;
  let guardianConsent = false;

  if (isMinor) {
    guardianName = typeof guardian?.guardianName === 'string' ? guardian.guardianName.trim() : '';
    const normGuardianMob = normalizeIndianMobile(guardian?.guardianMobile);
    guardianMobile = normGuardianMob || null;
    guardianConsent = guardian?.guardianConsent === true;

    if (!guardianName || guardianName.length < 2) {
      errors.push({ field: 'guardian_name', code: 'GUARDIAN_NAME_REQUIRED' });
    }
    if (!isValidIndianMobile(normGuardianMob)) {
      errors.push({ field: 'guardian_mobile', code: 'GUARDIAN_MOBILE_INVALID' });
    }
    if (!guardianConsent) {
      errors.push({ field: 'guardian_consent', code: 'GUARDIAN_CONSENT_REQUIRED' });
    }
  }

  if (!isValidRecoveryPin(recoveryPin)) {
    errors.push({ field: 'recovery_pin', code: 'INVALID_PIN' });
  }

  if (consentAccepted !== true) {
    errors.push({ field: 'consent_accepted', code: 'CONSENT_REQUIRED' });
  }

  return {
    valid: errors.length === 0,
    errors,
    normalizedCore: {
      fullName,
      mobileNumber,
      email,
      locality,
      age,
      ageGroup,
      gender,
      address,
      emergencyContact,
      isMinor,
      guardianName,
      guardianMobile,
      guardianConsent,
    },
    cleanResponses,
  };
}
