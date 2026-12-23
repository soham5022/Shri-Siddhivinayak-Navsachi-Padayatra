import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import i18n from '../i18n';
import type { StaffRole } from '../types/database';

let mockAuthState: {
  user: { id: string } | null;
  session: { access_token: string } | null;
  profile: { full_name: string; email: string; assigned_checkpoint: string | null; is_active: boolean } | null;
  role: StaffRole | null;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isActive: boolean;
  loading: boolean;
  sessionExpired: boolean;
} = {
  user: null,
  session: null,
  profile: null,
  role: null,
  isSuperAdmin: false,
  isAdmin: false,
  isActive: false,
  loading: false,
  sessionExpired: false,
};

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    ...mockAuthState,
    configured: true,
    signIn: async () => ({ error: null }),
    signOut: async () => {},
    refreshAuth: async () => {},
  }),
}));

const mockPerformScan = vi.fn();

vi.mock('../services/volunteerService', () => ({
  fetchVolunteerEvents: async () => [
    {
      id: 'ev-2027',
      slug: 'padayatra-2027',
      edition_year: 2027,
      edition_label_mr: '२०२७',
      edition_label_en: '2027',
      title_mr: 'पदयात्रा',
      title_en: 'Padayatra 2027',
      tagline_mr: '',
      tagline_en: '',
      event_date: null,
      date_confirmed: false,
      registration_status: 'open',
      is_published: true,
      is_current: true,
      is_archived: false,
      pass_code_prefix: 'SSNP-2027',
      created_by: null,
      created_at: '',
      updated_at: '',
    },
  ],
  fetchMyVolunteerActivity: async () => ({ checkInsCount: 2, badgesCount: 1, couponsCount: 1 }),
  performVolunteerScanAction: (...args: unknown[]) => mockPerformScan(...args),
}));

import { ProtectedRoute } from '../components/ProtectedRoute';
import { VolunteerPortalPage } from '../pages/VolunteerPortalPage';

describe('Role-Based Permissions & Duplicate Check-In Prevention', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    mockPerformScan.mockReset();
  });

  it('denies volunteer access to Admin route and allows volunteer/event_admin/super_admin routing', () => {
    mockAuthState = {
      user: { id: 'vol-1' },
      session: { access_token: 'tok-vol' },
      profile: { full_name: 'Sevak', email: 'sevak@test.org', assigned_checkpoint: 'Gate 1', is_active: true },
      role: 'volunteer',
      isSuperAdmin: false,
      isAdmin: false,
      isActive: true,
      loading: false,
      sessionExpired: false,
    };

    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['event_admin', 'super_admin']}>
                <div>Admin Secret Area</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByText('Admin Secret Area')).toBeNull();
    expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
    unmount();

    const volRender = render(
      <MemoryRouter initialEntries={['/volunteer']}>
        <Routes>
          <Route
            path="/volunteer"
            element={
              <ProtectedRoute allowedRoles={['volunteer', 'event_admin', 'super_admin']}>
                <div>Volunteer Area</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Volunteer Area')).toBeInTheDocument();
    volRender.unmount();

    mockAuthState = {
      user: { id: 'ev-adm-1' },
      session: { access_token: 'tok-ev' },
      profile: { full_name: 'Event Admin', email: 'ev@test.org', assigned_checkpoint: null, is_active: true },
      role: 'event_admin',
      isSuperAdmin: false,
      isAdmin: true,
      isActive: true,
      loading: false,
      sessionExpired: false,
    };

    const evRender = render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['event_admin', 'super_admin']}>
                <div>Event Admin Workspace</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Event Admin Workspace')).toBeInTheDocument();
    evRender.unmount();

    const superOnlyRender = render(
      <MemoryRouter initialEntries={['/super-only']}>
        <Routes>
          <Route
            path="/super-only"
            element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <div>Super Admin Vault</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByText('Super Admin Vault')).toBeNull();
    expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
    superOnlyRender.unmount();
  });

  it('prevents unauthenticated and deactivated staff from accessing protected routes', () => {
    mockAuthState = {
      user: null,
      session: null,
      profile: null,
      role: null,
      isSuperAdmin: false,
      isAdmin: false,
      isActive: false,
      loading: false,
      sessionExpired: false,
    };

    const unauth = render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/login" element={<div>Staff Login Screen</div>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['event_admin', 'super_admin']}>
                <div>Admin Secret Area</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Staff Login Screen')).toBeInTheDocument();
    unauth.unmount();

    mockAuthState = {
      user: { id: 'admin-1' },
      session: { access_token: 'tok-adm' },
      profile: { full_name: 'Old Admin', email: 'old@test.org', assigned_checkpoint: null, is_active: false },
      role: 'super_admin',
      isSuperAdmin: true,
      isAdmin: true,
      isActive: false,
      loading: false,
      sessionExpired: false,
    };

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['event_admin', 'super_admin']}>
                <div>Admin Secret Area</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
  });

  it('handles QR verification, single check-in, and duplicate check-in rejection', async () => {
    mockAuthState = {
      user: { id: 'vol-1' },
      session: { access_token: 'tok-vol' },
      profile: { full_name: 'Sevak', email: 'sevak@test.org', assigned_checkpoint: 'Gate 1', is_active: true },
      role: 'volunteer',
      isSuperAdmin: false,
      isAdmin: false,
      isActive: true,
      loading: false,
      sessionExpired: false,
    };

    mockPerformScan
      .mockResolvedValueOnce({
        errorCode: null,
        data: {
          verification: {
            participantId: 'p-1',
            registrationCode: 'SSNP-2027-K8M4P2',
            fullName: 'Devotee Fixture',
            participantStatus: 'confirmed',
            passStatus: 'active',
            checkedIn: false,
            checkedInAt: null,
            badgeEnabled: true,
            badgeDistributed: false,
            badgeDistributedAt: null,
            couponEnabled: true,
            couponDistributed: false,
            couponDistributedAt: null,
          },
        },
      })
      .mockResolvedValueOnce({
        errorCode: 'ALREADY_CHECKED_IN',
        data: {
          verification: {
            participantId: 'p-1',
            registrationCode: 'SSNP-2027-K8M4P2',
            fullName: 'Devotee Fixture',
            participantStatus: 'confirmed',
            passStatus: 'active',
            checkedIn: true,
            checkedInAt: '2027-01-10T05:30:00.000Z',
            badgeEnabled: true,
            badgeDistributed: false,
            badgeDistributedAt: null,
            couponEnabled: true,
            couponDistributed: false,
            couponDistributedAt: null,
          },
        },
      });

    render(
      <MemoryRouter>
        <VolunteerPortalPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/Active Edition/i)).toHaveValue('ev-2027');
    });

    fireEvent.click(screen.getByRole('button', { name: /Registration ID/i }));
    fireEvent.change(screen.getByLabelText(/Enter Registration ID/i), {
      target: { value: 'SSNP-2027-K8M4P2' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Verify Pass/i }));

    await waitFor(() => {
      expect(screen.getByText('Devotee Fixture')).toBeInTheDocument();
    });

    const checkInBtn = screen.getByRole('button', { name: /Record Check-In/i });
    fireEvent.click(checkInBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/duplicate check-in prevented/i);
      expect(screen.getByRole('button', { name: /Already Checked In/i })).toBeDisabled();
    });
  });
});
