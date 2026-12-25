import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import i18n from '../i18n';
import type { AdminParticipantRow, StaffRole } from '../types/database';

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

const mockToggleBadge = vi.fn(async (..._args: unknown[]) => {});

vi.mock('../services/adminService', () => ({
  toggleBadgeDistribution: (...args: unknown[]) => mockToggleBadge(...args),
  updateParticipantStatus: vi.fn(async () => {}),
  updateDigitalPassStatus: vi.fn(async () => {}),
}));

import { ProtectedRoute } from '../components/ProtectedRoute';
import { AdminParticipantsTab } from '../components/admin/AdminParticipantsTab';

describe('Role-Based Permissions & Traditional Badge Distribution Controls', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    mockToggleBadge.mockClear();
  });

  it('denies non-admin access to /admin and enforces event_admin vs super_admin route boundaries', () => {
    mockAuthState = {
      user: { id: 'vol-1' },
      session: { access_token: 'tok-vol' },
      profile: { full_name: 'Coordinator', email: 'coord@test.org', assigned_checkpoint: null, is_active: true },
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

  it('allows manual physical badge distribution checkbox toggling without digital QR verification', async () => {
    const refreshSpy = vi.fn(async () => {});
    const participant: AdminParticipantRow = {
      id: 'p-1',
      event_id: 'ev-2027',
      registration_code: 'SSNP-2027-K8M4P2',
      full_name: 'Devotee Fixture',
      mobile_number: '9876543210',
      email: null,
      locality: 'Airoli',
      age_group: '18_35',
      gender: 'male',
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
    };

    render(
      <AdminParticipantsTab
        eventId="ev-2027"
        passPrefix="SSNP-2027"
        fields={[]}
        participants={[participant]}
        onRefresh={refreshSpy}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Badge Distribution \(A4 Print \/ PDF\)/i }));
    const cb = screen.getByRole('checkbox', { name: /Badge distributed for Devotee Fixture/i });
    expect(cb).not.toBeChecked();

    fireEvent.click(cb);

    await waitFor(() => {
      expect(mockToggleBadge).toHaveBeenCalledWith('ev-2027', 'p-1', true, 'live');
      expect(refreshSpy).toHaveBeenCalledTimes(1);
    });
  });
});
