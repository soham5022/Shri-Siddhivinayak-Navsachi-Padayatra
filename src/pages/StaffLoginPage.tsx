import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Lock, ShieldAlert } from 'lucide-react';
import { SacredKalashCrest } from '../components/SacredMotifs';
import { SeoHead } from '../components/SeoHead';
import { useAuth } from '../context/AuthContext';
import type { SupportedLanguage } from '../types/padayatra';

export const StaffLoginPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, role, isActive, loading, configured, signIn, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentLang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';

  useEffect(() => {
    if (loading || !user || !isActive) return;
    if (role === 'super_admin' || role === 'event_admin') {
      navigate('/admin', { replace: true });
    }
  }, [isActive, loading, navigate, role, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await signIn(email, password);
      if (res.error) {
        setErrorMsg(
          res.error === 'SUPABASE_NOT_CONFIGURED'
            ? t('auth.notConfigured')
            : t('auth.invalidCredentials')
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6EBDA] text-[#302018] flex flex-col justify-center px-4 py-12">
      <SeoHead noindex canonicalPath="/login" />
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#650E1B] hover:text-[#B44B09]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('common.backToHome')}</span>
          </Link>

          <div className="inline-flex border border-[#C9A24D]/60 bg-[#FFF8ED] p-0.5">
            <button
              type="button"
              onClick={() => void i18n.changeLanguage('mr')}
              className={`px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                currentLang === 'mr' ? 'bg-[#650E1B] text-[#FFF8ED]' : 'text-[#302018]'
              }`}
            >
              मराठी
            </button>
            <button
              type="button"
              onClick={() => void i18n.changeLanguage('en')}
              className={`px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                currentLang === 'en' ? 'bg-[#650E1B] text-[#FFF8ED]' : 'text-[#302018]'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="border border-[#C9A24D] bg-[#FFF8ED] p-7 sm:p-8 shadow-md">
          <div className="flex flex-col items-center text-center mb-6">
            <SacredKalashCrest className="h-12 w-12 mb-3" />
            <h1 className="font-display devanagari-safe text-2xl font-semibold text-[#650E1B]">
              {t('auth.loginTitle')}
            </h1>
            <p className="text-xs sm:text-sm text-[#5C463B] mt-1.5 leading-relaxed">
              {t('auth.loginSubtitle')}
            </p>
          </div>

          {!configured && (
            <div className="mb-5 border border-amber-700/40 bg-amber-50 p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">{t('auth.notConfigured')}</p>
                <p className="mt-1 opacity-85">{t('auth.setupInstructions')}</p>
              </div>
            </div>
          )}

          {user && isActive && !loading && role === 'volunteer' && (
            <div className="mb-5 border border-red-800/40 bg-red-50 p-3.5 text-xs text-red-900 space-y-2">
              <p className="font-semibold">{t('auth.unauthorizedBody')}</p>
              <button
                type="button"
                onClick={() => void signOut()}
                className="underline font-medium text-[#650E1B] cursor-pointer"
              >
                {t('auth.signOut')}
              </button>
            </div>
          )}

          {user && !isActive && !loading && (
            <div className="mb-5 border border-red-800/40 bg-red-50 p-3.5 text-xs text-red-900 space-y-2">
              <p className="font-semibold">{t('auth.inactiveAccount')}</p>
              <button
                type="button"
                onClick={() => void signOut()}
                className="underline font-medium text-[#650E1B] cursor-pointer"
              >
                {t('auth.signOut')}
              </button>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 border border-red-800/40 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-900"
            >
              <AlertCircle className="h-4 w-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="staff-email" className="block text-sm font-semibold text-[#302018] mb-1">
                {t('auth.emailLabel')}
              </label>
              <input
                id="staff-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="w-full min-h-[44px] border border-[#C9A24D] bg-white px-3.5 py-2 text-sm text-[#302018]"
              />
            </div>

            <div>
              <label htmlFor="staff-password" className="block text-sm font-semibold text-[#302018] mb-1">
                {t('auth.passwordLabel')}
              </label>
              <input
                id="staff-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full min-h-[44px] border border-[#C9A24D] bg-white px-3.5 py-2 text-sm text-[#302018]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !configured}
              className="w-full inline-flex min-h-[46px] items-center justify-center gap-2 bg-[#650E1B] px-5 py-2.5 text-sm font-semibold text-[#FFF8ED] border border-[#C9A24D]/70 hover:bg-[#440710] disabled:opacity-55 transition-colors cursor-pointer"
            >
              <Lock className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
              <span>{submitting ? t('auth.signingIn') : t('auth.signInBtn')}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
