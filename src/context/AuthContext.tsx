import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { StaffProfile, StaffRole } from '../types/database';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: StaffProfile | null;
  role: StaffRole | null;
  isActive: boolean;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const loadRoleAndProfile = useCallback(async (userId: string) => {
    if (!supabase) return;

    const [profileRes, roleRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
    ]);

    setProfile((profileRes.data as StaffProfile | null) ?? null);
    const fetchedRole = roleRes.data?.role;
    setRole(fetchedRole === 'admin' || fetchedRole === 'volunteer' ? fetchedRole : null);
  }, []);

  const refreshAuth = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data } = await supabase.auth.getSession();
      setSession(data.session ?? null);
      if (data.session?.user) {
        await loadRoleAndProfile(data.session.user.id);
      } else {
        setProfile(null);
        setRole(null);
      }
    } finally {
      setLoading(false);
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
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        void loadRoleAndProfile(nextSession.user.id);
      } else {
        setProfile(null);
        setRole(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadRoleAndProfile, refreshAuth]);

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
    if (data.user) {
      await loadRoleAndProfile(data.user.id);
    }
    return { error: null };
  };

  const signOut = async () => {
    if (!supabase) return;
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
        isActive: Boolean(profile?.is_active),
        loading,
        configured: isSupabaseConfigured,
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
