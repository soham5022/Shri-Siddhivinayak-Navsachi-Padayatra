import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { StaffRole } from '../types/database';

interface ProtectedRouteProps {
  allowedRoles: StaffRole[];
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  children,
}) => {
  const { t } = useTranslation();
  const { user, role, isActive, loading, signOut } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF8ED] flex items-center justify-center text-sm text-[#5C463B]">
        {t('common.loading')}
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isActive || !role || !allowedRoles.includes(role)) {
    return (
      <div className="min-h-screen bg-[#F6EBDA] flex items-center justify-center p-4">
        <div className="max-w-md w-full border border-[#C9A24D] bg-[#FFF8ED] p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#650E1B] mb-3" aria-hidden="true" />
          <h1 className="font-display devanagari-safe text-2xl font-semibold text-[#650E1B] mb-2">
            {t('auth.unauthorizedTitle')}
          </h1>
          <p className="text-sm text-[#5C463B] mb-6">{t('auth.unauthorizedBody')}</p>
          <div className="flex items-center justify-center gap-3">
            <Link
              to="/"
              className="border border-[#C9A24D] px-4 py-2 text-sm font-medium text-[#650E1B]"
            >
              {t('common.backToHome')}
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="bg-[#650E1B] px-4 py-2 text-sm font-medium text-[#FFF8ED] cursor-pointer"
            >
              {t('auth.signOut')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
