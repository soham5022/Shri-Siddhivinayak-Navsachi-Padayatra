import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { isAdminRole, type StaffProfile, type StaffRole } from '../types/database';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: StaffProfile | null;
  role: StaffRole | null;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isActive: boolean;
  loading: boolean;
  configured: boolean;
  sessionExpired: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function parseRole(raw: unknown): StaffRole | null {
  if (raw === 'super_admin' || raw === 'event_admin' || raw === 'volunteer') {
    return raw;
  }
  if (raw === 'admin') {
    return 'event_admin';
  }
  return null;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [sessionExpired, setSessionExpired] = useState<boolean>(false);

  const mountedRef = useRef(true);
  const hadSessionRef = useRef(false);
  const currentUserIdRef = useRef<string | null>(null);
  const authSyncSeqRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadRoleAndProfile = useCallback(async (userId: string) => {
    if (!supabase) return;

    const [profileRes, roleRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
    ]);

    if (!mountedRef.current) return;
    setProfile((profileRes.data as StaffProfile | null) ?? null);
    setRole(parseRole(roleRes.data?.role));
  }, []);

  const syncSessionState = useCallback(
    async (nextSession: Session | null, event?: string) => {
      const seq = ++authSyncSeqRef.current;
      hadSessionRef.current = Boolean(nextSession);

      if (nextSession?.user) {
        const nextUserId = nextSession.user.id;
        const isSameActiveUser =
          currentUserIdRef.current === nextUserId && event === 'TOKEN_REFRESHED';

        setSession(nextSession);
        setSessionExpired(false);

        if (isSameActiveUser) {
          return;
        }

        currentUserIdRef.current = nextUserId;
        setLoading(true);
        try {
          await loadRoleAndProfile(nextUserId);
        } finally {
          if (mountedRef.current && authSyncSeqRef.current === seq) {
            setLoading(false);
          }
        }
      } else {
        currentUserIdRef.current = null;
        setSession(null);
        setProfile(null);
        setRole(null);
        if (mountedRef.current && authSyncSeqRef.current === seq) {
          setLoading(false);
        }
      }
    },
    [loadRoleAndProfile]
  );

  const refreshAuth = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    const seq = ++authSyncSeqRef.current;
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.getSession();
      if (!mountedRef.current || authSyncSeqRef.current !== seq) return;

      if (error) {
        hadSessionRef.current = false;
        currentUserIdRef.current = null;
        setSession(null);
        setProfile(null);
        setRole(null);
        return;
      }

      const nextSession = data.session ?? null;
      hadSessionRef.current = Boolean(nextSession);
      currentUserIdRef.current = nextSession?.user?.id ?? null;
      setSession(nextSession);

      if (nextSession?.user) {
        setSessionExpired(false);
        await loadRoleAndProfile(nextSession.user.id);
      } else {
        setProfile(null);
        setRole(null);
      }
    } finally {
      if (mountedRef.current && authSyncSeqRef.current === seq) {
        setLoading(false);
      }
    }
  }, [loadRoleAndProfile]);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    void refreshAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'INITIAL_SESSION') {
        return;
      }
      if (event === 'SIGNED_OUT' && hadSessionRef.current) {
        setSessionExpired(true);
      }
      void syncSessionState(nextSession, event);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [refreshAuth, syncSessionState]);

  const signIn = async (email: string, password: string): Promise<{ error: string | null }> => {
    if (!supabase) {
      return { error: 'SUPABASE_NOT_CONFIGURED' };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) {
      return { error: error.message };
    }
    await syncSessionState(data.session ?? null, 'SIGNED_IN');
    return { error: null };
  };

  const signOut = async () => {
    if (!supabase) return;
    hadSessionRef.current = false;
    currentUserIdRef.current = null;
    setSessionExpired(false);
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        role,
        isSuperAdmin: role === 'super_admin',
        isAdmin: isAdminRole(role),
        isActive: Boolean(profile?.is_active),
        loading,
        configured: isSupabaseConfigured,
        sessionExpired,
        signIn,
        signOut,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
