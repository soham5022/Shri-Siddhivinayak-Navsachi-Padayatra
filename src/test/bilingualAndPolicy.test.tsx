import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import i18n from '../i18n';
import { buildFallbackBundle } from '../services/publicEventService';
import type { PublicEventBundle } from '../types/database';

let mockBundle: PublicEventBundle = buildFallbackBundle();

vi.mock('../context/EventContext', () => ({
  usePublicEvent: () => ({
    bundle: mockBundle,
    loading: false,
    refreshEvent: async () => {},
  }),
  EventProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import { HomePage } from '../pages/HomePage';
import { RegistrationPage } from '../pages/RegistrationPage';
import { DigitalPassPage } from '../pages/DigitalPassPage';
import { CountdownSection } from '../components/CountdownSection';
import { AdminAppearanceTab } from '../components/admin/AdminAppearanceTab';

describe('Bilingual Marathi-English & Missing Information Policy', () => {
  beforeEach(async () => {
    mockBundle = buildFallbackBundle();
    await i18n.changeLanguage('mr');
  });

  it('defaults to Marathi and switches smoothly between Marathi and English', async () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(document.documentElement.lang).toBe('mr');
    expect(screen.getAllByText(/नोंदणी लवकरच/i).length).toBeGreaterThan(0);

    const enButtons = screen.getAllByRole('button', { name: /Switch language to English/i });
    await act(async () => {
      fireEvent.click(enButtons[0]);
      await i18n.changeLanguage('en');
    });

    expect(document.documentElement.lang).toBe('en');
    expect(screen.getAllByText(/Registration Opening Soon/i).length).toBeGreaterThan(0);
  });

  it('hides countdown and gallery when official date and photos are absent', () => {
    const { container } = render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(container.querySelector('#gallery')).toBeNull();
    expect(screen.queryByText(/Days/i)).toBeNull();
    expect(screen.queryByText(/दिवस/i)).toBeNull();
  });

  it('renders countdown only when date_confirmed is true and event_date is set', async () => {
    await i18n.changeLanguage('en');
    mockBundle = {
      ...buildFallbackBundle(),
      event: {
        ...buildFallbackBundle().event,
        date_confirmed: true,
        event_date: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(),
      },
    };

    render(<CountdownSection />);
    expect(screen.getByText(/Confirmed Event Date/i)).toBeInTheDocument();
    expect(screen.getByText(/Days/i)).toBeInTheDocument();
  });

  it('keeps registration form disabled when coming_soon or closed, and enables when open', async () => {
    await i18n.changeLanguage('en');

    const { unmount } = render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegistrationPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/Registration Opening Soon/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Complete Registration/i })).toBeNull();
    unmount();

    mockBundle = {
      ...buildFallbackBundle(),
      event: { ...buildFallbackBundle().event, registration_status: 'closed' },
    };

    const closedRender = render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegistrationPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText(/Registration Currently Closed/i)).toBeInTheDocument();
    closedRender.unmount();

    mockBundle = {
      ...buildFallbackBundle(),
      event: { ...buildFallbackBundle().event, registration_status: 'open' },
      registrationFields: [
        {
          id: 'f1',
          event_id: mockBundle.event.id,
          field_key: 'full_name',
          field_type: 'text',
          label_mr: 'पूर्ण नाव',
          label_en: 'Full Name',
          placeholder_mr: null,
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
          id: 'f2',
          event_id: mockBundle.event.id,
          field_key: 'mobile_number',
          field_type: 'tel',
          label_mr: 'मोबाईल क्रमांक',
          label_en: 'Mobile Number',
          placeholder_mr: null,
          placeholder_en: '10 digits',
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
      ],
    };

    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegistrationPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Mobile Number/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Complete Registration/i })).toBeInTheDocument();
  });

  it('displays 21st edition branding, founder lockup, primary contact, and gates unapproved poster and secondary phone', async () => {
    await i18n.changeLanguage('en');
    mockBundle = buildFallbackBundle();

    const { rerender } = render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText(/NAVI MUMBAI'S BIGGEST PADYATRA UTSAV/i)).toBeInTheDocument();
    expect(screen.getAllByText(/21 Years\. One Faith\. One Divine Journey\./i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Shri Anand Kamat/i)).toBeInTheDocument();
    expect(screen.getAllByText(/\+91 8433716465/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/\+91 8976571622/)).toBeNull();
    expect(screen.getByText(/Official Invitation Poster Coming Soon/i)).toBeInTheDocument();
    expect(screen.getByText(/Faith • Devotion • Service • Commitment/i)).toBeInTheDocument();

    mockBundle = {
      ...mockBundle,
      settings: {
        ...mockBundle.settings,
        poster_published: true,
        poster_image_url: 'https://example.org/poster.jpg',
        secondary_contact_published: true,
        whatsapp_confirmed: true,
      },
    };

    rerender(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Download Poster/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Message on WhatsApp/i })).toBeInTheDocument();
    expect(screen.getByText(/\+91 8976571622/)).toBeInTheDocument();
  });

  it('renders Registration Success reveal screen in Marathi and English with public-only event share', async () => {
    window.sessionStorage.setItem(
      'padayatra_active_pass',
      JSON.stringify({
        registrationCode: 'SSNP-2027-SUCC99',
        qrPayload: 'SSNP1:' + 'a'.repeat(64),
        participantName: 'प्रणव कुलकर्णी',
        status: 'confirmed',
        passStatus: 'active',
        issuedAt: '2027-01-01T00:00:00.000Z',
        eventId: 'ev-2027',
        editionNumber: 21,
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
      })
    );

    await i18n.changeLanguage('mr');
    const { rerender } = render(
      <MemoryRouter
        initialEntries={[
          { pathname: '/pass/SSNP-2027-SUCC99', state: { justRegistered: true } },
        ]}
      >
        <Routes>
          <Route path="/pass/:code" element={<DigitalPassPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('आपली नोंदणी यशस्वी झाली आहे!')).toBeInTheDocument();
    expect(screen.getAllByText('प्रणव कुलकर्णी').length).toBeGreaterThan(0);
    expect(screen.getAllByText('SSNP-2027-SUCC99').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /निमंत्रण शेअर करा/i })).toBeInTheDocument();

    await act(async () => {
      await i18n.changeLanguage('en');
    });
    rerender(
      <MemoryRouter
        initialEntries={[
          { pathname: '/pass/SSNP-2027-SUCC99', state: { justRegistered: true } },
        ]}
      >
        <Routes>
          <Route path="/pass/:code" element={<DigitalPassPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Your Divine Journey Begins Here.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Share Event Invitation/i })).toBeInTheDocument();
    window.sessionStorage.removeItem('padayatra_active_pass');
  });

  it('renders Admin Website Appearance controls with focal point selector and section toggles', async () => {
    await i18n.changeLanguage('en');
    const fallback = buildFallbackBundle();

    render(
      <AdminAppearanceTab
        event={fallback.event}
        settings={fallback.settings}
        onRefresh={async () => {}}
        onOpenGallery={() => {}}
      />
    );

    expect(screen.getByText(/Website Appearance & Visual Identity/i)).toBeInTheDocument();
    expect(screen.getByText(/Hero Image Focal Point/i)).toBeInTheDocument();
    expect(screen.getByText(/Show 21st Edition commemorative emblem/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Manage Year-Wise Gallery Photos/i })).toBeInTheDocument();
  });
});
