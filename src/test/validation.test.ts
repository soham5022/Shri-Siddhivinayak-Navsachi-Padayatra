import { describe, expect, it } from 'vitest';
import {
  isSensitiveFieldDefinition,
  isValidEmail,
  isValidIndianMobile,
  isValidRecoveryPin,
  normalizeIndianMobile,
  validateRegistrationFormClient,
} from '../lib/validation';
import type { RegistrationFieldConfig } from '../types/database';

const SAMPLE_FIELDS: RegistrationFieldConfig[] = [
  {
    id: 'f1',
    event_id: 'ev-1',
    field_key: 'full_name',
    field_type: 'text',
    label_mr: 'पूर्ण नाव',
    label_en: 'Full Name',
    placeholder_mr: null,
    placeholder_en: null,
    help_text_mr: null,
    help_text_en: null,
    options: [],
    is_required: true,
    is_enabled: true,
    is_system: true,
    validation_rules: { minLength: 2, maxLength: 120 },
    display_order: 1,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'f2',
    event_id: 'ev-1',
    field_key: 'mobile_number',
    field_type: 'tel',
    label_mr: 'मोबाईल क्रमांक',
    label_en: 'Mobile Number',
    placeholder_mr: null,
    placeholder_en: null,
    help_text_mr: null,
    help_text_en: null,
    options: [],
    is_required: true,
    is_enabled: true,
    is_system: true,
    validation_rules: {},
    display_order: 2,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'f3',
    event_id: 'ev-1',
    field_key: 'age_group',
    field_type: 'select',
    label_mr: 'वयोगट',
    label_en: 'Age Group',
    placeholder_mr: null,
    placeholder_en: null,
    help_text_mr: null,
    help_text_en: null,
    options: [
      { value: '18_35', label_mr: '१८-३५', label_en: '18-35' },
      { value: '36_55', label_mr: '३६-५५', label_en: '36-55' },
    ],
    is_required: false,
    is_enabled: true,
    is_system: false,
    validation_rules: {},
    display_order: 3,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'f4',
    event_id: 'ev-1',
    field_key: 'email',
    field_type: 'email',
    label_mr: 'ईमेल',
    label_en: 'Email',
    placeholder_mr: null,
    placeholder_en: null,
    help_text_mr: null,
    help_text_en: null,
    options: [],
    is_required: false,
    is_enabled: true,
    is_system: false,
    validation_rules: {},
    display_order: 4,
    created_at: '',
    updated_at: '',
  },
];

describe('Registration Validation & Privacy Rules', () => {
  it('normalizes and validates 10-digit Indian mobile numbers', () => {
    expect(normalizeIndianMobile('+91 98765-43210')).toBe('9876543210');
    expect(normalizeIndianMobile('09876543210')).toBe('9876543210');
    expect(isValidIndianMobile('9876543210')).toBe(true);
    expect(isValidIndianMobile('5123456789')).toBe(false);
    expect(isValidIndianMobile('12345')).toBe(false);
  });

  it('validates emails and 4-6 digit recovery PINs', () => {
    expect(isValidEmail('devotee@example.com')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidRecoveryPin('4825')).toBe(true);
    expect(isValidRecoveryPin('123456')).toBe(true);
    expect(isValidRecoveryPin('123')).toBe(false);
    expect(isValidRecoveryPin('abcd')).toBe(false);
  });

  it('blocks sensitive Aadhaar/PAN/Passport fields from form definitions', () => {
    expect(isSensitiveFieldDefinition('aadhaar_number')).toBe(true);
    expect(isSensitiveFieldDefinition('custom_id', 'आधार क्रमांक', 'Aadhaar ID')).toBe(true);
    expect(isSensitiveFieldDefinition('pan_card')).toBe(true);
    expect(isSensitiveFieldDefinition('locality', 'विभाग', 'Locality')).toBe(false);
  });

  it('enforces required fields, format checks, PIN, and privacy consent', () => {
    const errors = validateRegistrationFormClient(
      SAMPLE_FIELDS,
      {
        full_name: 'A',
        mobile_number: '123',
        age_group: 'invalid_option',
        email: 'bad-email',
      },
      '12',
      false
    );

    expect(errors.full_name).toBe('TOO_SHORT');
    expect(errors.mobile_number).toBe('INVALID_MOBILE');
    expect(errors.age_group).toBe('INVALID_OPTION');
    expect(errors.email).toBe('INVALID_EMAIL');
    expect(errors.recovery_pin).toBe('INVALID_PIN');
    expect(errors.consent_accepted).toBe('CONSENT_REQUIRED');
  });

  it('passes valid devotee registration payload with optional fields omitted', () => {
    const errors = validateRegistrationFormClient(
      SAMPLE_FIELDS,
      {
        full_name: 'सोहम राजेश मगर',
        mobile_number: '+91 9876543210',
      },
      '4825',
      true
    );

    expect(Object.keys(errors)).toHaveLength(0);
  });

  it('requires guardian details and explicit consent when participant age is under 18', () => {
    const formWithAge = [
      ...SAMPLE_FIELDS.slice(0, 2),
      {
        ...SAMPLE_FIELDS[0],
        id: 'f-age',
        field_key: 'age',
        field_type: 'number' as const,
        label_mr: 'वय',
        label_en: 'Age',
        validation_rules: { min: 1, max: 110 },
      },
    ];

    const missingGuardianErrors = validateRegistrationFormClient(
      formWithAge,
      {
        full_name: 'अथर्व देशमुख',
        mobile_number: '9876543210',
        age: '14',
      },
      '4825',
      true,
      { guardianName: '', guardianMobile: '123', guardianConsent: false }
    );

    expect(missingGuardianErrors.guardian_name).toBe('GUARDIAN_NAME_REQUIRED');
    expect(missingGuardianErrors.guardian_mobile).toBe('GUARDIAN_MOBILE_INVALID');
    expect(missingGuardianErrors.guardian_consent).toBe('GUARDIAN_CONSENT_REQUIRED');

    const validMinorErrors = validateRegistrationFormClient(
      formWithAge,
      {
        full_name: 'अथर्व देशमुख',
        mobile_number: '9876543210',
        age: '14',
      },
      '4825',
      true,
      { guardianName: 'राजेश देशमुख', guardianMobile: '9820112233', guardianConsent: true }
    );

    expect(Object.keys(validMinorErrors)).toHaveLength(0);
  });

  it('validates all 5 inspected Google Form registration fields including radio gender options', () => {
    const form2026Fields: RegistrationFieldConfig[] = [
      SAMPLE_FIELDS[0],
      {
        ...SAMPLE_FIELDS[0],
        id: 'f-gender',
        field_key: 'gender',
        field_type: 'radio',
        label_mr: 'लिंग',
        label_en: 'GENDER',
        options: [
          { value: 'male', label_mr: 'पुरुष', label_en: 'MALE' },
          { value: 'female', label_mr: 'स्त्री', label_en: 'Female' },
        ],
        is_required: true,
        is_system: false,
      },
      {
        ...SAMPLE_FIELDS[0],
        id: 'f-age',
        field_key: 'age',
        field_type: 'number',
        label_mr: 'वय',
        label_en: 'AGE',
        validation_rules: { min: 1, max: 110 },
        is_required: true,
        is_system: false,
      },
      SAMPLE_FIELDS[1],
      {
        ...SAMPLE_FIELDS[0],
        id: 'f-address',
        field_key: 'address',
        field_type: 'textarea',
        label_mr: 'पत्ता',
        label_en: 'ADDRESS',
        validation_rules: { minLength: 5, maxLength: 300 },
        is_required: true,
        is_system: false,
      },
    ];

    const invalidRadio = validateRegistrationFormClient(
      form2026Fields,
      {
        full_name: 'Soham Magar',
        gender: 'other_unlisted',
        age: '26',
        mobile_number: '9876543210',
        address: 'Sector 5, Airoli, Navi Mumbai',
      },
      '4825',
      true
    );
    expect(invalidRadio.gender).toBe('INVALID_OPTION');

    const validSubmission = validateRegistrationFormClient(
      form2026Fields,
      {
        full_name: 'Soham Magar',
        gender: 'male',
        age: '26',
        mobile_number: '9876543210',
        address: 'Sector 5, Airoli, Navi Mumbai',
      },
      '4825',
      true
    );
    expect(Object.keys(validSubmission)).toHaveLength(0);
  });
});
