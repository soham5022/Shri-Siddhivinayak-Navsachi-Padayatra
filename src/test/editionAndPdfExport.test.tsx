import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import i18n from '../i18n';
import { buildFallbackBundle } from '../services/publicEventService';
import { Navbar } from '../components/Navbar';
import { DigitalPassCard } from '../components/DigitalPassCard';
import { AdminParticipantsTab } from '../components/admin/AdminParticipantsTab';
import {
  extractLastFourDigits,
  filterAlphabeticalBadgeParticipants,
  paginateBadgeRows,
  renderBadgeListPageCanvas,
} from '../lib/badgeListPdf';
import type { AdminParticipantRow } from '../types/database';

vi.mock('../context/EventContext', () => ({
  usePublicEvent: () => ({
    bundle: buildFallbackBundle(),
    loading: false,
    refreshEvent: async () => {},
  }),
}));

const ROOT = path.resolve(__dirname, '..', '..');

const SAMPLE_PARTICIPANTS: AdminParticipantRow[] = [
  {
    id: 'p1',
    event_id: 'ev-2027',
    registration_code: 'SSNP-2027-AAAA11',
    full_name: 'Soham Fixture',
    mobile_number: '9876543210',
    email: 'private@example.invalid',
    locality: 'Airoli',
    address: 'Sensitive street address should not show on badge sheet',
    age_group: '18_35',
    gender: null,
    emergency_contact: null,
    status: 'confirmed',
    consent_accepted: true,
    consent_accepted_at: '',
    language_preference: 'mr',
    admin_notes: null,
    created_at: '2027-01-01T10:00:00.000Z',
    updated_at: '2027-01-01T10:00:00.000Z',
    pass_status: 'active',
    badge_distributed_at: null,
  },
  {
    id: 'p2',
    event_id: 'ev-2027',
    registration_code: 'SSNP-2027-BBBB22',
    full_name: 'Amit Kulkarni',
    mobile_number: '9876501234',
    email: null,
    locality: 'Thane',
    age_group: '36_55',
    gender: null,
    emergency_contact: null,
    status: 'pending',
    consent_accepted: true,
    consent_accepted_at: '',
    language_preference: 'en',
    admin_notes: null,
    created_at: '2027-01-01T11:00:00.000Z',
    updated_at: '2027-01-01T11:00:00.000Z',
    pass_status: 'active',
    badge_distributed_at: '2027-01-10T08:00:00.000Z',
  },
  {
    id: 'p3',
    event_id: 'ev-2027',
    registration_code: 'SSNP-2027-CCCC33',
    full_name: 'Cancelled Devotee',
    mobile_number: '9876599999',
    email: null,
    locality: 'Airoli',
    age_group: null,
    gender: null,
    emergency_contact: null,
    status: 'cancelled',
    consent_accepted: true,
    consent_accepted_at: '',
    language_preference: 'mr',
    admin_notes: null,
    created_at: '2027-01-01T12:00:00.000Z',
    updated_at: '2027-01-01T12:00:00.000Z',
    pass_status: 'revoked',
  },
];

describe('Edition Isolation, Mobile Navigation, Optional Pass & Traditional Badge Distribution', () => {
  it('verifies annual edition clone function excludes participant PII and resets date/status', () => {
    const fnSql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/003_functions_and_seed.sql'),
      'utf-8'
    );

    expect(fnSql).toContain('CREATE OR REPLACE FUNCTION public.clone_event_edition');
    expect(fnSql).toContain('date_confirmed');
    expect(fnSql).toContain("'coming_soon'");
    const cloneSection = fnSql.split('CREATE OR REPLACE FUNCTION public.clone_event_edition')[1].split('$$;')[1];
    expect(cloneSection).not.toContain('INSERT INTO public.participants');
    expect(cloneSection).not.toContain('INSERT INTO public.digital_passes');
    expect(cloneSection).not.toContain('INSERT INTO public.attendance');
    expect(cloneSection).not.toContain('INSERT INTO public.distributions');
  });

  it('supports accessible mobile navigation drawer toggle on small viewports', async () => {
    await i18n.changeLanguage('en');
    render(
      <MemoryRouter>
        <Navbar onOpenRegistrationNotice={() => {}} />
      </MemoryRouter>
    );

    const openMenuBtn = screen.getByRole('button', { name: /Open navigation menu/i });
    expect(openMenuBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(openMenuBtn);
    expect(screen.getByRole('button', { name: /Close navigation menu/i })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    expect(screen.getByRole('navigation', { name: /Mobile navigation/i })).toBeInTheDocument();
  });

  it('renders Optional Registration Pass Card without QR code and with Marathi not-compulsory notice', async () => {
    await i18n.changeLanguage('mr');
    const { container } = render(
      <DigitalPassCard
        pass={{
          registrationCode: 'SSNP-2027-X9K2M4',
          participantName: 'सोहम राजेश मगर',
          status: 'confirmed',
          passStatus: 'active',
          issuedAt: '2027-01-01T10:00:00.000Z',
          eventId: 'ev-2027',
          eventTitleMr: 'श्री सिद्धिविनायक नवसाची पदयात्रा',
          eventTitleEn: 'Shri Siddhivinayak Navsachi Padayatra',
          editionLabelMr: '२०२७',
          editionLabelEn: '2027',
          eventDate: null,
          dateConfirmed: false,
          organizerNameMr: 'अपना फाउंडेशन, ऐरोली',
          organizerNameEn: 'Apna Foundation, Airoli',
          footerNoteMr: null,
          footerNoteEn: null,
        }}
      />
    );

    expect(screen.getByText('सोहम राजेश मगर')).toBeInTheDocument();
    expect(screen.getByText('SSNP-2027-X9K2M4')).toBeInTheDocument();
    expect(
      screen.getByText(
        'पदयात्रेच्या दिवशी नोंदणी यादीमध्ये आपले नाव तपासून स्वयंसेवकांकडून बॅज प्राप्त करावा. नोंदणी पावती सोबत आणणे बंधनकारक नाही.'
      )
    ).toBeInTheDocument();
    expect(container.querySelector('img[alt*="QR"]')).toBeNull();
    expect(screen.getByRole('button', { name: /नोंदणी पावती डाउनलोड करा \(PDF\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /पावती प्रिंट करा/i })).toBeInTheDocument();
  });

  it('filters participants cleanly and supports Traditional Alphabetical A4 Badge Distribution Register', async () => {
    await i18n.changeLanguage('en');
    render(
      <AdminParticipantsTab
        eventId="ev-2027"
        passPrefix="SSNP-2027"
        fields={[]}
        onRefresh={async () => {}}
        participants={SAMPLE_PARTICIPANTS}
      />
    );

    expect(screen.getByText('Soham Fixture')).toBeInTheDocument();
    expect(screen.getByText('Amit Kulkarni')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Search name, mobile, ID/i), {
      target: { value: 'BBBB22' },
    });
    expect(screen.queryByText('Soham Fixture')).toBeNull();
    expect(screen.getByText('Amit Kulkarni')).toBeInTheDocument();

    // Switch to Traditional Badge Distribution (A4 Print / PDF) Register
    fireEvent.click(screen.getByRole('button', { name: /Badge Distribution \(A4 Print \/ PDF\)/i }));

    expect(screen.getByText('Traditional Physical Badge Distribution Register')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Print A4 List/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Export A4 PDF/i })).toBeInTheDocument();

    // Excludes cancelled entries and unnecessary PII (full mobile / address / email hidden from badge register)
    expect(screen.getByText('Amit Kulkarni')).toBeInTheDocument();
    expect(screen.getByText('Soham Fixture')).toBeInTheDocument();
    expect(screen.queryByText('Cancelled Devotee')).toBeNull();
    expect(screen.queryByText('9876543210')).toBeNull();
    expect(screen.queryByText('private@example.invalid')).toBeNull();
    expect(screen.getByText('•••• 3210')).toBeInTheDocument();
    expect(screen.getByText('•••• 1234')).toBeInTheDocument();

    // Alphabetical range filter narrows to S only
    fireEvent.click(screen.getByRole('button', { name: /^S$/i }));
    expect(screen.getByText('Soham Fixture')).toBeInTheDocument();
    expect(screen.queryByText('Amit Kulkarni')).toBeNull();
  });

  it('sorts badge register alphabetically A-Z, masks to last 4 digits, paginates, and draws A4 headers & page numbers', () => {
    expect(extractLastFourDigits('+91 98765-43210')).toBe('3210');

    const { rows, totalRegistered } = filterAlphabeticalBadgeParticipants(SAMPLE_PARTICIPANTS, {
      alphabetFilter: 'ALL',
    });
    expect(totalRegistered).toBe(2); // Excludes cancelled
    expect(rows.map((r) => r.fullName)).toEqual(['Amit Kulkarni', 'Soham Fixture']);
    expect(rows[0].serialNo).toBe(1);
    expect(rows[0].mobileLast4).toBe('1234');
    expect(rows[0].badgeDistributed).toBe(true);

    const pages = paginateBadgeRows(rows, 1);
    expect(pages).toHaveLength(2);

    const fillTexts: string[] = [];
    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      measureText: vi.fn((text: string) => ({ width: text.length * 10 })),
      fillText: vi.fn((text: string) => fillTexts.push(text)),
    } as unknown as CanvasRenderingContext2D;

    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'canvas') {
        return { width: 0, height: 0, getContext: () => mockCtx } as unknown as HTMLCanvasElement;
      }
      return origCreate(tag);
    });

    try {
      renderBadgeListPageCanvas({
        pageRows: pages[0],
        pageIndex: 0,
        totalPages: 2,
        totalRegistered: 2,
        filteredCount: 2,
        eventTitle: 'Shri Siddhivinayak Navsachi Padayatra',
        organizerName: 'Apna Foundation, Airoli',
        editionLabel: '21st Edition',
        alphabetLabel: 'All',
        lang: 'en',
        printedAtLabel: '25 Dec 2026',
      });
      expect(fillTexts).toContain('Sr. No.');
      expect(fillTexts).toContain('Participant Name (Alphabetical)');
      expect(fillTexts).toContain('Mobile (Last 4)');
      expect(fillTexts).toContain('Badge Given');
      expect(fillTexts).toContain('Page 1 of 2');
      expect(fillTexts).toContain('Total Registered Participants');
    } finally {
      vi.restoreAllMocks();
    }
  });
});
