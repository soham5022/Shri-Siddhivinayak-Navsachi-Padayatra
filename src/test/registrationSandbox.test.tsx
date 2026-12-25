import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import i18n from '../i18n';
import { buildFallbackBundle } from '../services/publicEventService';
import type {
  AdminParticipantRow,
  DigitalPassPayload,
  EventEdition,
  PublicEventBundle,
  RegistrationFieldConfig,
} from '../types/database';

const mockSubmitPublicRegistration = vi.fn();
const mockInvokeSetMode = vi.fn();
const mockInvokeClearTestData = vi.fn();
const mockInvokeSheetsSync = vi.fn();

let mockBundle: PublicEventBundle = buildFallbackBundle();

const BASE_EVENT: EventEdition = {
  ...buildFallbackBundle().event,
  id: 'ev-2027-sandbox',
  registration_mode: 'CLOSED',
  registration_status: 'coming_soon',
};

const BASE_FIELDS: RegistrationFieldConfig[] = [
  {
    id: 'f-name',
    event_id: BASE_EVENT.id,
    field_key: 'full_name',
    field_type: 'text',
    label_mr: 'पूर्ण नाव',
    label_en: 'Full Name',
    placeholder_mr: 'पूर्ण नाव',
    placeholder_en: 'Full Name',
    help_text_mr: null,
    help_text_en: null,
    options: [],
    is_required: true,
    is_enabled: true,
    is_system: true,
    validation_rules: {},
    display_order: 1,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'f-gender',
    event_id: BASE_EVENT.id,
    field_key: 'gender',
    field_type: 'radio',
    label_mr: 'लिंग',
    label_en: 'Gender',
    placeholder_mr: null,
    placeholder_en: null,
    help_text_mr: null,
    help_text_en: null,
    options: [
      { value: 'male', label_mr: 'पुरुष', label_en: 'Male' },
      { value: 'female', label_mr: 'स्त्री', label_en: 'Female' },
    ],
    is_required: true,
    is_enabled: true,
    is_system: true,
    validation_rules: {},
    display_order: 2,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'f-age',
    event_id: BASE_EVENT.id,
    field_key: 'age',
    field_type: 'number',
    label_mr: 'वय',
    label_en: 'Age',
    placeholder_mr: null,
    placeholder_en: 'Age',
    help_text_mr: null,
    help_text_en: null,
    options: [],
    is_required: true,
    is_enabled: true,
    is_system: true,
    validation_rules: {},
    display_order: 3,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'f-mobile',
    event_id: BASE_EVENT.id,
    field_key: 'mobile_number',
    field_type: 'tel',
    label_mr: 'मोबाईल क्रमांक',
    label_en: 'Mobile Number',
    placeholder_mr: null,
    placeholder_en: '9876543210',
    help_text_mr: null,
    help_text_en: null,
    options: [],
    is_required: true,
    is_enabled: true,
    is_system: true,
    validation_rules: {},
    display_order: 4,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'f-addr',
    event_id: BASE_EVENT.id,
    field_key: 'address',
    field_type: 'textarea',
    label_mr: 'पत्ता',
    label_en: 'Address',
    placeholder_mr: null,
    placeholder_en: 'Address',
    help_text_mr: null,
    help_text_en: null,
    options: [],
    is_required: true,
    is_enabled: true,
    is_system: true,
    validation_rules: {},
    display_order: 5,
    created_at: '',
    updated_at: '',
  },
];

const TEST_PARTICIPANT_ROW: AdminParticipantRow = {
  id: 'p-test-1',
  event_id: BASE_EVENT.id,
  record_environment: 'test',
  registration_code: 'TEST-SSNP-2027-00001',
  full_name: 'Sandbox Tester 1',
  mobile_number: '9999911122',
  gender: 'male',
  age: 28,
  age_group: 'Adult (18+)',
  locality: 'Airoli Test',
  address: 'Sector 5, Airoli Test Corridor',
  email: null,
  emergency_contact: null,
  status: 'confirmed',
  guardian_name: null,
  guardian_mobile: null,
  language_preference: 'mr',
  consent_accepted: true,
  consent_accepted_at: '2026-12-24T05:00:00Z',
  admin_notes: null,
  created_at: '2026-12-24T05:00:00Z',
  updated_at: '2026-12-24T05:00:00Z',
  pass_status: 'active',
  badge_distributed_at: null,
};

let currentControlEvent: EventEdition = { ...BASE_EVENT };

vi.mock('../context/EventContext', () => ({
  usePublicEvent: () => ({
    bundle: mockBundle,
    loading: false,
    refreshEvent: async () => {},
  }),
  EventProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'adm-1' },
    session: { access_token: 'admin-jwt-token' },
    profile: { full_name: 'Admin User', email: 'admin@test.org', assigned_checkpoint: null, is_active: true },
    role: 'super_admin',
    isSuperAdmin: true,
    isAdmin: true,
    isActive: true,
    loading: false,
    sessionExpired: false,
    configured: true,
    signIn: async () => ({ error: null }),
    signOut: async () => {},
    refreshAuth: async () => {},
  }),
}));

vi.mock('../services/publicEventService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/publicEventService')>();
  return {
    ...actual,
    submitPublicRegistration: (...args: unknown[]) => mockSubmitPublicRegistration(...args),
    saveActivePassToSession: vi.fn(),
  };
});

vi.mock('../services/adminService', () => ({
  fetchAllEvents: async () => [currentControlEvent],
  fetchEventSettings: async () => buildFallbackBundle().settings,
  fetchParticipantsWithOperations: async (_eventId: string, env: string) => ({
    participants: env === 'test' ? [TEST_PARTICIPANT_ROW] : [],
    fields: BASE_FIELDS,
  }),
  fetchEditionContent: async (table: string) => {
    if (table === 'registration_fields') return BASE_FIELDS;
    return [];
  },
  fetchStaffList: async () => [],
  fetchSheetSyncSummary: async (_eventId: string, _settings: unknown, env: string) => ({
    connected: true,
    gsheetEnabled: true,
    spreadsheetId: 'test-sheet-id',
    worksheetName: env === 'test' ? 'TEST_Registrations' : 'Registrations',
    summaryWorksheet: env === 'test' ? 'TEST_Event Summary' : 'Event Summary',
    lastSyncAt: '2026-12-24T05:00:00Z',
    syncedCount: env === 'test' ? 1 : 0,
    pendingCount: 0,
    failedCount: 0,
    recentJobs: [],
  }),
  invokeAdminSandboxSetMode: (...args: unknown[]) => mockInvokeSetMode(...args),
  invokeAdminSandboxClearTestData: (...args: unknown[]) => mockInvokeClearTestData(...args),
  invokeGoogleSheetsSync: (...args: unknown[]) => mockInvokeSheetsSync(...args),
  upsertEventSettings: vi.fn(async () => buildFallbackBundle().settings),
}));

import { DigitalPassCard } from '../components/DigitalPassCard';
import { RegistrationFormBody } from '../components/RegistrationFormBody';
import { renderPassCanvas } from '../lib/passPdf';
import { RegistrationPage } from '../pages/RegistrationPage';
import { AdminRegistrationControlPage } from '../pages/AdminRegistrationControlPage';
import { AdminTestingCentreTab } from '../components/admin/AdminTestingCentreTab';

const makeSamplePass = (overrides: Partial<DigitalPassPayload> = {}): DigitalPassPayload => ({
  eventId: BASE_EVENT.id,
  registrationCode: 'SSNP-2027-00001',
  participantName: 'Devotee Sample',
  eventTitleMr: 'श्री सिद्धिविनायक नवसाची पदयात्रा',
  eventTitleEn: 'Shri Siddhivinayak Navsachi Padayatra',
  editionLabelMr: '२०२७',
  editionLabelEn: '2027',
  editionNumber: 21,
  organizerNameMr: 'अपना फाउंडेशन, ऐरोली',
  organizerNameEn: 'Apna Foundation, Airoli',
  eventDate: null,
  dateConfirmed: false,
  status: 'confirmed',
  passStatus: 'active',
  issuedAt: '2026-12-24T05:00:00Z',
  footerNoteMr: null,
  footerNoteEn: null,
  recordEnvironment: 'live',
  ...overrides,
});

describe('Secure Registration Sandbox & Registration Success Flow', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    mockBundle = buildFallbackBundle();
    currentControlEvent = { ...BASE_EVENT };
    mockSubmitPublicRegistration.mockReset();
    mockInvokeSetMode.mockReset();
    mockInvokeClearTestData.mockReset();
    mockInvokeSheetsSync.mockReset();
  });

  it('watermarks TEST DigitalPassCard & A5 PDF canvas without QR while keeping LIVE passes unwatermarked', async () => {
    const testPass = makeSamplePass({
      registrationCode: 'TEST-SSNP-2027-00001',
      recordEnvironment: 'test',
    });

    const { rerender } = render(<DigitalPassCard pass={testPass} />);
    await waitFor(() => {
      expect(screen.getAllByText(/TEST PASS — NOT VALID FOR ENTRY/i).length).toBeGreaterThan(0);
    });
    expect(screen.getByText('TEST-SSNP-2027-00001')).toBeInTheDocument();

    rerender(<DigitalPassCard pass={makeSamplePass()} />);
    expect(screen.queryByText(/TEST PASS — NOT VALID FOR ENTRY/i)).toBeNull();
    expect(screen.getByText('SSNP-2027-00001')).toBeInTheDocument();

    const fillTextCalls: string[] = [];
    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'center',
      globalAlpha: 1,
      beginPath: vi.fn(),
      arc: vi.fn(),
      clip: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      drawImage: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      measureText: vi.fn((text: string) => ({ width: text.length * 14 })),
      fillText: vi.fn((text: string) => fillTextCalls.push(text)),
    } as unknown as CanvasRenderingContext2D;

    const origCreateElement = document.createElement.bind(document);
    const origImage = globalThis.Image;
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: () => mockCtx,
        } as unknown as HTMLCanvasElement;
      }
      return origCreateElement(tagName);
    });
    class InstantMockImage {
      crossOrigin = '';
      onload: (() => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      set src(_val: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    globalThis.Image = InstantMockImage as unknown as typeof Image;

    try {
      await renderPassCanvas(testPass, 'en');
      expect(fillTextCalls).toContain('TEST PASS — NOT VALID FOR ENTRY');
      expect(fillTextCalls).not.toContain(
        'Show this QR code to an authorized volunteer for registration verification.'
      );

      fillTextCalls.length = 0;
      await renderPassCanvas(makeSamplePass(), 'en');
      expect(fillTextCalls).not.toContain('TEST PASS — NOT VALID FOR ENTRY');
    } finally {
      vi.restoreAllMocks();
      globalThis.Image = origImage;
    }
  });

  it('displays Registration Success Page with name, ID, required Marathi/English instructions, optional receipt PDF download, and Return to Homepage without PIN', async () => {
    mockBundle = {
      ...buildFallbackBundle(),
      event: {
        ...buildFallbackBundle().event,
        id: BASE_EVENT.id,
        registration_mode: 'LIVE',
        registration_status: 'open',
      },
      registrationFields: BASE_FIELDS,
    };

    mockSubmitPublicRegistration.mockResolvedValueOnce({
      errorCode: null,
      status: 201,
      data: {
        pass: makeSamplePass({
          participantName: 'Ramesh Rajesh Kulkarni',
          registrationCode: 'SSNP-2027-00042',
        }),
      },
    });

    await i18n.changeLanguage('mr');
    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegistrationPage />} />
          <Route path="/" element={<div>Public Homepage</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByLabelText(/पिन|PIN/i)).toBeNull();
    fireEvent.change(screen.getByLabelText(/पूर्ण नाव/i), {
      target: { value: 'Ramesh Rajesh Kulkarni' },
    });
    fireEvent.click(screen.getByLabelText(/^पुरुष$/i));
    fireEvent.change(screen.getByLabelText(/^वय/i), { target: { value: '32' } });
    fireEvent.change(screen.getByLabelText(/मोबाईल क्रमांक/i), {
      target: { value: '9876543210' },
    });
    fireEvent.change(screen.getByLabelText(/पत्ता/i), {
      target: { value: 'Sector 5, Airoli' },
    });
    fireEvent.click(screen.getByLabelText(/मी पदयात्रेची नियमावली मान्य करतो/i));
    fireEvent.click(screen.getByRole('button', { name: /नोंदणी पूर्ण करा/i }));

    await waitFor(() => {
      expect(screen.getByText('आपली नोंदणी यशस्वी झाली आहे!')).toBeInTheDocument();
    });

    expect(
      screen.getByText(
        'पदयात्रेच्या दिवशी नोंदणी यादीमध्ये आपले नाव तपासून स्वयंसेवकांकडून बॅज प्राप्त करावा.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('नोंदणी पावती सोबत आणणे बंधनकारक नाही.')).toBeInTheDocument();
    expect(screen.getByText('गणपती बाप्पा मोरया!')).toBeInTheDocument();
    expect(screen.getAllByText('Ramesh Rajesh Kulkarni').length).toBeGreaterThan(0);
    expect(screen.getAllByText('SSNP-2027-00042').length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('button', { name: /नोंदणी पावती डाउनलोड करा \(PDF\)/i }).length
    ).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /मुख्यपृष्ठावर परत जा/i })).toHaveAttribute('href', '/');

    await act(async () => {
      await i18n.changeLanguage('en');
    });
    await waitFor(() => {
      expect(screen.getByText('Registration Successful!')).toBeInTheDocument();
    });
    expect(
      screen.getAllByRole('button', { name: /Download Registration Receipt \(PDF\)/i }).length
    ).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /Return to Homepage/i })).toHaveAttribute('href', '/');
  });

  it('keeps public /register blocked in TEST & CLOSED modes and excludes test UI from public RegistrationFormBody', () => {
    mockBundle = {
      ...buildFallbackBundle(),
      event: {
        ...buildFallbackBundle().event,
        registration_mode: 'TEST',
        registration_status: 'open',
      },
      registrationFields: BASE_FIELDS,
    };

    const { unmount } = render(
      <MemoryRouter initialEntries={['/register?test=1']}>
        <Routes>
          <Route path="/register" element={<RegistrationPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/Registration Opening Soon/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Fill Sample Data/i })).toBeNull();
    unmount();

    const sandboxRender = render(
      <MemoryRouter>
        <RegistrationFormBody
          event={{ ...BASE_EVENT, registration_mode: 'TEST' }}
          fields={BASE_FIELDS}
          sandboxMode={true}
          accessToken="admin-jwt-token"
          onSuccess={() => {}}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/TEST MODE — No official registration will be created/i)).toBeInTheDocument();
    const fillBtn = screen.getByRole('button', { name: /Fill Sample Data/i });
    fireEvent.click(fillBtn);

    const mobileInput = screen.getByLabelText(/Mobile Number/i) as HTMLInputElement;
    expect(mobileInput.value).toMatch(/^99999\d{5}$/);
    sandboxRender.unmount();
  });

  it('renders Registration Control Centre without QR scanner and requires CLEAR TEST DATA to wipe sandbox', async () => {
    mockInvokeClearTestData.mockResolvedValue({
      data: {
        ok: true,
        summary: { deleted_participants: 1, deleted_passes: 1, deleted_sync_jobs: 1 },
        sheetCleared: true,
      },
      errorCode: null,
      status: 200,
    });

    render(
      <MemoryRouter>
        <AdminRegistrationControlPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Enable Test Mode/i })).toBeInTheDocument();
    });
    expect(screen.getByText('Registration Control Centre & Secure Sandbox')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Preview Registration Form/i })).toBeInTheDocument();
    expect(
      screen.getAllByRole('link', { name: /Start Test Registration/i }).length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /Open Public Registration \(LIVE\)/i })).toBeInTheDocument();
    expect(screen.getByText('TEST-SSNP-2027-00001')).toBeInTheDocument();
    expect(screen.getAllByText(/TEST_Registrations/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Test QR Scanner/i)).toBeNull();

    // Clear Test Data confirmation gate
    fireEvent.click(screen.getByRole('button', { name: /Clear Test Data/i }));
    const executeBtn = screen.getByRole('button', { name: /Permanently Delete Test Data/i });
    expect(executeBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Type CLEAR TEST DATA/i), {
      target: { value: 'CLEAR TEST DATA' },
    });
    expect(executeBtn).toBeEnabled();
    fireEvent.click(executeBtn);

    await waitFor(() => {
      expect(mockInvokeClearTestData).toHaveBeenCalledWith(
        expect.objectContaining({ eventId: BASE_EVENT.id, confirmText: 'CLEAR TEST DATA' }),
        'admin-jwt-token'
      );
    });
  });

  it('starts E2E Testing Centre in Pending state and marks DB steps Blocked when edition mode is CLOSED', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (url: RequestInfo | URL) => {
      const target = String(url);
      if (target.includes('volunteer-scan')) {
        return new Response(JSON.stringify({ errorCode: 'QR_OPERATIONS_DISABLED' }), { status: 410 });
      }
      if (target.includes('recover-pass')) {
        return new Response(JSON.stringify({ errorCode: 'PASS_RECOVERY_DISABLED' }), { status: 410 });
      }
      return new Response(JSON.stringify({ errorCode: 'UNAUTHORIZED' }), { status: 401 });
    });

    try {
      render(
        <AdminTestingCentreTab
          event={{ ...BASE_EVENT, registration_mode: 'CLOSED' }}
          settings={buildFallbackBundle().settings}
          fields={BASE_FIELDS}
          testParticipants={[]}
          testSheetSummary={null}
          accessToken="admin-jwt-token"
          onRefresh={async () => {}}
        />
      );

      expect(screen.getAllByText('Pending').length).toBe(8);
      expect(screen.queryByText('Passed')).toBeNull();

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /Run End-to-End Sandbox Verification/i }));
      });

      await waitFor(() => {
        expect(screen.getAllByText('Blocked').length).toBe(4);
      });
      expect(screen.getAllByText('Passed').length).toBe(4);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('enforces sandbox isolation in SQL migration 012 and Edge Functions', () => {
    const sql012 = readFileSync(
      resolve(process.cwd(), 'supabase/migrations/012_registration_sandbox.sql'),
      'utf8'
    );
    expect(sql012).toContain('chk_registration_mode_public_gate');
    expect(sql012).toContain("CHECK (registration_mode = 'LIVE' OR registration_status <> 'open')");
    expect(sql012).toContain('uq_participants_id_event_env');
    expect(sql012).toContain('prevent_participant_env_change');
    expect(sql012).toContain('IMMUTABLE_RECORD_ENVIRONMENT');
    expect(sql012).toContain('next_registration_code');
    expect(sql012).toContain('TEST_Registrations');
    expect(sql012).toContain('clear_sandbox_test_data');
    expect(sql012).toContain("record_environment = 'test'");

    const volunteerScanFn = readFileSync(
      resolve(process.cwd(), 'supabase/functions/volunteer-scan/index.ts'),
      'utf8'
    );
    expect(volunteerScanFn).toContain('QR_OPERATIONS_DISABLED');
    expect(volunteerScanFn).toContain('410');

    const recoverPassFn = readFileSync(
      resolve(process.cwd(), 'supabase/functions/recover-pass/index.ts'),
      'utf8'
    );
    expect(recoverPassFn).toContain('PASS_RECOVERY_DISABLED');
    expect(recoverPassFn).toContain('410');

    const sheetsSyncFn = readFileSync(
      resolve(process.cwd(), 'supabase/functions/google-sheets-sync/index.ts'),
      'utf8'
    );
    expect(sheetsSyncFn).toContain('SANDBOX_ISOLATION_VIOLATION');
    expect(sheetsSyncFn).toContain('TEST_Registrations');

    const sandboxAdminFn = readFileSync(
      resolve(process.cwd(), 'supabase/functions/admin-sandbox/index.ts'),
      'utf8'
    );
    expect(sandboxAdminFn).toContain('CLEAR TEST DATA');
    expect(sandboxAdminFn).toContain('clear_sandbox_test_data');
  });
});
