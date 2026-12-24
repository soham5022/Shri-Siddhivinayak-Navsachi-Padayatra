import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import i18n from '../i18n';

const mockGetSession = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockSignOut = vi.fn();
let authCallback: ((event: string, session: unknown) => void) | null = null;

const mockFrom = vi.fn((table: string) => ({
  select: () => ({
    eq: () => ({
      maybeSingle: async () => {
        if (table === 'profiles') {
          return {
            data: {
              id: '00000000-0000-0000-0000-000000000001',
              full_name: 'Test Admin',
              email: 'staff.admin@example.org',
              phone: null,
              assigned_checkpoint: null,
              is_active: true,
              created_at: '',
              updated_at: '',
            },
            error: null,
          };
        }
        return {
          data: { role: 'super_admin' },
          error: null,
        };
      },
    }),
  }),
}));

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabaseUrl: 'https://example.supabase.co',
  supabaseAnonKey: 'anon-key',
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
      signInWithPassword: (creds: { email: string; password: string }) =>
        mockSignInWithPassword(creds),
      signOut: () => mockSignOut(),
      onAuthStateChange: (cb: (event: string, session: unknown) => void) => {
        authCallback = cb;
        return {
          data: {
            subscription: {
              unsubscribe: vi.fn(),
            },
          },
        };
      },
    },
    from: (table: string) => mockFrom(table),
  },
}));

import { AuthProvider } from '../context/AuthContext';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { StaffLoginPage } from '../pages/StaffLoginPage';

describe('AuthContext Login & Session Stability', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    authCallback = null;
    mockGetSession.mockReset();
    mockSignInWithPassword.mockReset();
    mockSignOut.mockReset();
    mockFrom.mockClear();
  });

  it('navigates cleanly from /login to protected /admin without looping getSession or freezing on token refresh', async () => {
    mockGetSession.mockResolvedValue({ data: { session: null }, error: null });

    const sessionPayload = {
      access_token: 'jwt-1',
      user: { id: '00000000-0000-0000-0000-000000000001', email: 'staff.admin@example.org' },
    };

    mockSignInWithPassword.mockImplementation(async () => {
      // Simulate Supabase firing onAuthStateChange alongside signInWithPassword response
      authCallback?.('SIGNED_IN', { ...sessionPayload });
      return { data: { session: { ...sessionPayload }, user: sessionPayload.user }, error: null };
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<StaffLoginPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['event_admin', 'super_admin']}>
                  <div>Loaded Admin Dashboard</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    const emailInput = await screen.findByLabelText(/Email Address/i);
    const passInput = screen.getByLabelText(/Password/i);

    fireEvent.change(emailInput, { target: { value: 'STAFF.ADMIN@EXAMPLE.ORG' } });
    fireEvent.change(passInput, { target: { value: 'Secret123!' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByText('Loaded Admin Dashboard')).toBeInTheDocument();
    });

    // Regression check: getSession must only execute once at mount, never loop on session state changes
    expect(mockGetSession).toHaveBeenCalledTimes(1);
    expect(mockSignInWithPassword).toHaveBeenCalledWith({
      email: 'staff.admin@example.org',
      password: 'Secret123!',
    });

    // Background token refresh for same user must NOT unmount the protected route with Loading screen
    authCallback?.('TOKEN_REFRESHED', { ...sessionPayload, access_token: 'jwt-2' });
    expect(screen.getByText('Loaded Admin Dashboard')).toBeInTheDocument();
  });
});
