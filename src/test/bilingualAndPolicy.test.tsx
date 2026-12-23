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
import { CountdownSection } from '../components/CountdownSection';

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
    expect(screen.getAllByText(/Registration Soon/i).length).toBeGreaterThan(0);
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
});
