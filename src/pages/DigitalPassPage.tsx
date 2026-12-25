import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Home, KeyRound, Search, Ticket, WifiOff } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { RegistrationModal } from '../components/RegistrationModal';
import { DigitalPassCard } from '../components/DigitalPassCard';
import { TempleDivider } from '../components/SacredMotifs';
import { SeoHead } from '../components/SeoHead';
import { usePublicEvent } from '../context/EventContext';
import {
  loadActivePassFromSession,
  recoverDigitalPass,
  saveActivePassToSession,
} from '../services/publicEventService';
import type { DigitalPassPayload } from '../types/database';

export const DigitalPassPage: React.FC = () => {
  const { t } = useTranslation();
  const { bundle } = usePublicEvent();
  const { code: routeCode } = useParams<{ code?: string }>();
  const [modalOpen, setModalOpen] = useState(false);

  const [activePass, setActivePass] = useState<DigitalPassPayload | null>(() => {
    const saved = loadActivePassFromSession();
    if (!saved) return null;
    if (routeCode && saved.registrationCode !== routeCode.toUpperCase()) {
      return null;
    }
    return saved;
  });

  const [verifyMode, setVerifyMode] = useState<'code' | 'name'>('code');
  const [mobileNumber, setMobileNumber] = useState('');
  const [recoveryPin, setRecoveryPin] = useState('');
  const [registrationCode, setRegistrationCode] = useState(routeCode ?? '');
  const [fullName, setFullName] = useState('');
  const [recovering, setRecovering] = useState(false);
  const [recoverError, setRecoverError] = useState<string | null>(null);
  const [recoverSuccess, setRecoverSuccess] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  React.useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoverError(null);
    setRecoverSuccess(false);
    setRecovering(true);

    try {
      const res = await recoverDigitalPass({
        eventId: bundle.source === 'supabase' ? bundle.event.id : undefined,
        mobileNumber,
        recoveryPin,
        registrationCode: verifyMode === 'code' ? registrationCode : undefined,
        fullName: verifyMode === 'name' ? fullName : undefined,
      });

      if (res.errorCode || !res.data?.pass) {
        setRecoverError(
          res.errorCode === 'RATE_LIMITED'
            ? t('pass.recoverRateLimited')
            : res.errorCode === 'NETWORK_ERROR'
            ? t('volunteer.errors.NETWORK_ERROR')
            : res.errorCode === 'SUPABASE_NOT_CONFIGURED'
            ? t('registrationValidation.SUPABASE_NOT_CONFIGURED')
            : t('pass.recoverError')
        );
        return;
      }

      saveActivePassToSession(res.data.pass);
      setActivePass(res.data.pass);
      setRecoverSuccess(true);
    } finally {
      setRecovering(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF5DF] text-[#160B07]">
      <SeoHead
        title={`${t('pass.pageTitle')} — ${bundle.event.title_mr}`}
        description={t('pass.pageSubtitle')}
        canonicalPath="/pass"
      />
      <Navbar onOpenRegistrationNotice={() => setModalOpen(true)} />

      <main className="flex-1 temple-paper-surface pt-24 pb-12 sm:pt-28 sm:pb-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
          <div className="no-print text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <h1 className="font-display devanagari-safe text-3xl sm:text-4xl font-semibold text-[#450609] mb-3">
              {t('pass.pageTitle')}
            </h1>
            <TempleDivider className="mb-4" />
            <p className="text-sm sm:text-base text-[#5C463B]">{t('pass.pageSubtitle')}</p>
          </div>

          {!isOnline && (
            <div
              role="alert"
              className="no-print mb-6 flex items-center gap-2 border border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-950 max-w-2xl mx-auto"
            >
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('common.offlineBanner')}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Active Digital Pass Display */}
            <div className="lg:col-span-7">
              {recoverSuccess && (
                <div
                  role="status"
                  className="no-print mb-5 flex items-start gap-2.5 border border-emerald-800/35 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 max-w-lg mx-auto"
                >
                  <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{t('pass.recoverSuccess')}</span>
                </div>
              )}

              {activePass ? (
                <DigitalPassCard pass={activePass} />
              ) : (
                <div className="no-print border border-dashed border-[#C9A24D]/75 bg-[#F6EBDA]/65 p-8 sm:p-10 text-center max-w-lg mx-auto">
                  <Ticket className="mx-auto h-10 w-10 text-[#650E1B]/70 mb-3" aria-hidden="true" />
                  <h2 className="font-display devanagari-safe text-xl font-semibold text-[#650E1B] mb-2">
                    {t('pass.noPassTitle')}
                  </h2>
                  <p className="text-sm text-[#5C463B] mb-5 leading-relaxed">
                    {t('pass.noPassDescription')}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {bundle.event.registration_status === 'open' &&
                      (bundle.event.registration_mode ?? 'CLOSED') === 'LIVE' && (
                        <Link
                          to="/register"
                          className="inline-flex min-h-[44px] items-center justify-center bg-[#650E1B] px-6 py-2.5 text-sm font-medium text-[#FFF8ED] border border-[#C9A24D]/60 hover:bg-[#440710]"
                        >
                          {t('pass.newRegistrationBtn')}
                        </Link>
                      )}
                    <Link
                      to="/"
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#D4AF37] bg-[#FFF5DF] px-5 py-2.5 text-sm font-semibold text-[#450609] hover:bg-[#FAF0D7]"
                    >
                      <Home className="h-4 w-4 text-[#9E3E00]" aria-hidden="true" />
                      <span>{t('common.backToHome')}</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Secure Pass Recovery Panel */}
            <div className="no-print lg:col-span-5">
              <div className="border border-[#C9A24D]/70 bg-[#FFF8ED] p-6 sm:p-7 shadow-xs">
                <div className="flex items-center gap-2.5 mb-2">
                  <KeyRound className="h-5 w-5 text-[#E87524]" aria-hidden="true" />
                  <h2 className="font-display devanagari-safe text-xl sm:text-2xl font-semibold text-[#650E1B]">
                    {t('pass.recoverHeading')}
                  </h2>
                </div>

                <p className="text-xs sm:text-sm text-[#5C463B] leading-relaxed mb-5">
                  {t('pass.recoverDescription')}
                </p>

                {/* Verification Mode Switch */}
                <div
                  role="tablist"
                  className="grid grid-cols-2 border border-[#C9A24D]/60 bg-[#F6EBDA] p-0.5 mb-5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={verifyMode === 'code'}
                    onClick={() => setVerifyMode('code')}
                    className={`py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      verifyMode === 'code'
                        ? 'bg-[#650E1B] text-[#FFF8ED]'
                        : 'text-[#302018] hover:text-[#650E1B]'
                    }`}
                  >
                    {t('pass.verifyByCode')}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={verifyMode === 'name'}
                    onClick={() => setVerifyMode('name')}
                    className={`py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      verifyMode === 'name'
                        ? 'bg-[#650E1B] text-[#FFF8ED]'
                        : 'text-[#302018] hover:text-[#650E1B]'
                    }`}
                  >
                    {t('pass.verifyByName')}
                  </button>
                </div>

                <form onSubmit={handleRecoverSubmit} className="space-y-4">
                  {recoverError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 border border-red-800/35 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-900"
                    >
                      <AlertCircle className="h-4 w-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{recoverError}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="rec-mobile" className="block text-xs sm:text-sm font-semibold text-[#302018]">
                      {t('pass.mobileLabel')}
                    </label>
                    <input
                      id="rec-mobile"
                      type="tel"
                      inputMode="numeric"
                      required
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      placeholder="9876543210"
                      className="w-full min-h-[42px] border border-[#C9A24D] bg-white px-3 py-2 text-sm text-[#302018]"
                    />
                  </div>

                  {verifyMode === 'code' ? (
                    <div className="space-y-1.5">
                      <label htmlFor="rec-code" className="block text-xs sm:text-sm font-semibold text-[#302018]">
                        {t('pass.regCodeLabel')}
                      </label>
                      <input
                        id="rec-code"
                        type="text"
                        required
                        value={registrationCode}
                        onChange={(e) => setRegistrationCode(e.target.value.toUpperCase())}
                        placeholder="SSNP-2027-A7K3M9"
                        className="w-full min-h-[42px] border border-[#C9A24D] bg-white px-3 py-2 font-mono text-sm uppercase text-[#302018]"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label htmlFor="rec-name" className="block text-xs sm:text-sm font-semibold text-[#302018]">
                        {t('pass.fullNameLabel')}
                      </label>
                      <input
                        id="rec-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full min-h-[42px] border border-[#C9A24D] bg-white px-3 py-2 text-sm text-[#302018]"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="rec-pin" className="block text-xs sm:text-sm font-semibold text-[#302018]">
                      {t('pass.pinLabel')}
                    </label>
                    <input
                      id="rec-pin"
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={recoveryPin}
                      onChange={(e) => setRecoveryPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••"
                      className="w-full min-h-[42px] border border-[#C9A24D] bg-white px-3 py-2 text-sm tracking-widest text-[#302018]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={recovering}
                    className="w-full inline-flex min-h-[46px] items-center justify-center gap-2 bg-[#650E1B] px-5 py-2.5 text-sm font-semibold text-[#FFF8ED] border border-[#C9A24D]/70 hover:bg-[#440710] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Search className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
                    <span>{recovering ? t('pass.recoveringBtn') : t('pass.recoverBtn')}</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      <RegistrationModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};
