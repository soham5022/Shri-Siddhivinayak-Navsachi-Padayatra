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

vi.mock('../context/EventContext', () => ({
  usePublicEvent: () => ({
    bundle: buildFallbackBundle(),
    loading: false,
    refreshEvent: async () => {},
  }),
}));

const ROOT = path.resolve(__dirname, '..', '..');

describe('Edition Isolation, Mobile Navigation & Pass / Export Modules', () => {
  it('verifies annual edition clone function excludes participant PII and resets date/status', () => {
    const fnSql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/003_functions_and_seed.sql'),
      'utf-8'
    );

    expect(fnSql).toContain('CREATE OR REPLACE FUNCTION public.clone_event_edition');
    expect(fnSql).toContain('date_confirmed');
    expect(fnSql).toContain("'coming_soon'");
    // Ensures clone function never copies participants, digital_passes, attendance, or distributions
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

  it('renders Digital Pass Card with Registration ID, Participant Name, and Print/PDF controls', async () => {
    await i18n.changeLanguage('en');
    render(
      <DigitalPassCard
        pass={{
          registrationCode: 'SSNP-2027-X9K2M4',
          qrPayload: 'SSNP1:' + 'b'.repeat(64),
          participantName: 'Test Devotee',
          status: 'confirmed',
          passStatus: 'active',
          issuedAt: '2027-01-01T00:00:00.000Z',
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

    expect(screen.getByText('Test Devotee')).toBeInTheDocument();
    expect(screen.getByText('SSNP-2027-X9K2M4')).toBeInTheDocument();
    expect(screen.getByText(/Official date to be announced soon/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download PDF Pass/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Print Pass/i })).toBeInTheDocument();
  });

  it('filters participants cleanly in Admin Participants Tab', async () => {
    await i18n.changeLanguage('en');
    render(
      <AdminParticipantsTab
        eventId="ev-2027"
        passPrefix="SSNP-2027"
        fields={[]}
        onRefresh={async () => {}}
        participants={[
          {
            id: 'p1',
            event_id: 'ev-2027',
            registration_code: 'SSNP-2027-AAAA11',
            full_name: 'Soham Fixture',
            mobile_number: '9876543210',
            email: null,
            locality: 'Airoli',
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
            checked_in_at: '2027-01-05T05:00:00.000Z',
          },
          {
            id: 'p2',
            event_id: 'ev-2027',
            registration_code: 'SSNP-2027-BBBB22',
            full_name: 'Second Fixture',
            mobile_number: '9876500000',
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
            checked_in_at: null,
          },
        ]}
      />
    );

    expect(screen.getByText('Soham Fixture')).toBeInTheDocument();
    expect(screen.getByText('Second Fixture')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Search name, mobile, ID/i), {
      target: { value: 'BBBB22' },
    });

    expect(screen.queryByText('Soham Fixture')).toBeNull();
    expect(screen.getByText('Second Fixture')).toBeInTheDocument();
  });
});
