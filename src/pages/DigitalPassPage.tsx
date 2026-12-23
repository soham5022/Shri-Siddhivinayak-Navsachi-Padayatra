import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Home,
  KeyRound,
  QrCode,
  Search,
  Share2,
  WifiOff,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { RegistrationModal } from '../components/RegistrationModal';
import { DigitalPassCard } from '../components/DigitalPassCard';
import { SacredDivider, TwentyOneEditionCrest } from '../components/SacredMotifs';
import { usePublicEvent } from '../context/EventContext';
import { crestReveal, sanctumReveal } from '../lib/motion';
import {
  loadActivePassFromSession,
  recoverDigitalPass,
  saveActivePassToSession,
} from '../services/publicEventService';
import type { DigitalPassPayload } from '../types/database';

export const DigitalPassPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const shouldReduceMotion = useReducedMotion();
  const lang = i18n.language === 'en' ? 'en' : 'mr';
  const { code: routeCode } = useParams<{ code?: string }>();
  const location = useLocation();
  const justRegistered = Boolean(
    (location.state as { justRegistered?: boolean } | null)?.justRegistered
  );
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
  const [sharedCopied, setSharedCopied] = useState(false);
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

  const handleShareEventInvitation = async () => {
    // Privacy: Share ONLY the public homepage URL and event identity, never participant name/code.
    const publicUrl = typeof window !== 'undefined' ? `${window.location.origin}/` : '';
    const message = `${t('pass.sharePublicMessage')} ${publicUrl}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: t('common.eventTitle'),
          text: t('pass.sharePublicMessage'),
          url: publicUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(message);
        setSharedCopied(true);
        window.setTimeout(() => setSharedCopied(false), 2400);
      }
    } catch {
      // Clipboard blocked
    }
  };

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
    <div className="flex min-h-screen flex-col bg-[#FFF5DF] text-[#160B07]">
      <Navbar onOpenRegistrationNotice={() => setModalOpen(true)} />

      <main className="temple-paper-surface flex-1 pt-24 pb-16 sm:pt-28 sm:pb-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
          {/* Celebratory Registration Success Experience OR Standard Header */}
          {justRegistered && activePass ? (
            <motion.div
              variants={shouldReduceMotion ? undefined : sanctumReveal}
              initial={shouldReduceMotion ? undefined : 'hidden'}
              animate={shouldReduceMotion ? undefined : 'visible'}
              className="no-print mx-auto mb-12 max-w-3xl border border-[#D4AF37]/75 bg-[#450609] p-7 text-center text-[#FFF5DF] shadow-lg sm:p-10"
            >
              <motion.div
                variants={shouldReduceMotion ? undefined : crestReveal}
                initial={shouldReduceMotion ? undefined : 'hidden'}
                animate={shouldReduceMotion ? undefined : 'visible'}
              >
                <TwentyOneEditionCrest className="mx-auto mb-4 h-24 w-24" lang={lang} />
              </motion.div>

              <p className="font-display devanagari-safe text-sm font-semibold tracking-wide text-[#D4AF37]">
                {t('common.eventInvocation')}
              </p>
              <h1 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#FFF5DF] sm:text-4xl">
                {t('pass.welcomeTitle')}
              </h1>
              <p className="mx-auto mt-3 max-w-xl devanagari-safe text-sm leading-relaxed text-[#FFF5DF]/85 sm:text-base">
                {t('pass.welcomeSubtitle')}
              </p>

              <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-3 border border-[#D4AF37]/45 bg-[#650E1B]/75 px-5 py-2.5 text-sm">
                <span className="font-semibold text-[#FFF5DF]">{activePass.participantName}</span>
                <span className="text-[#D4AF37]">•</span>
                <span className="font-mono font-bold tracking-wider text-[#F58220]">
                  {activePass.registrationCode}
                </span>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleShareEventInvitation()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 bg-[#F58220] px-5 py-2 text-sm font-bold text-[#160B07] transition-colors hover:bg-[#ff9438]"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>{sharedCopied ? t('pass.shareCopied') : t('pass.shareEventBtn')}</span>
                </button>

                <Link
                  to="/"
                  className="inline-flex min-h-[44px] items-center gap-2 border border-[#D4AF37]/65 px-5 py-2 text-sm font-semibold text-[#FFF5DF] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37]/10"
                >
                  <Home className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                  <span>{t('common.backToHome')}</span>
                </Link>
              </div>
            </motion.div>
          ) : (
            <div className="no-print mx-auto mb-10 max-w-2xl text-center sm:mb-12">
              <h1 className="mb-3 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl">
                {t('pass.pageTitle')}
              </h1>
              <SacredDivider className="mx-auto mb-4 w-36 text-[#D4AF37]" />
              <p className="devanagari-safe text-sm text-[#160B07]/85 sm:text-base">
                {t('pass.pageSubtitle')}
              </p>
            </div>
          )}

          {!isOnline && (
            <div
              role="alert"
              className="no-print mx-auto mb-6 flex max-w-2xl items-center gap-2 border border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-950"
            >
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('common.offlineBanner')}</span>
            </div>
          )}

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Active Digital Pass Display */}
            <div className="lg:col-span-7">
              {recoverSuccess && (
                <div
                  role="status"
                  className="no-print mx-auto mb-5 flex max-w-lg items-start gap-2.5 border border-emerald-800/35 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span>{t('pass.recoverSuccess')}</span>
                </div>
              )}

              {activePass ? (
                <DigitalPassCard pass={activePass} />
              ) : (
                <div className="no-print mx-auto max-w-lg border border-dashed border-[#D4AF37]/75 bg-[#FAF0D7]/65 p-8 text-center sm:p-10">
                  <QrCode className="mx-auto mb-3 h-10 w-10 text-[#450609]/70" aria-hidden="true" />
                  <h2 className="mb-2 font-display devanagari-safe text-xl font-bold text-[#450609]">
                    {t('pass.noPassTitle')}
                  </h2>
                  <p className="mb-5 devanagari-safe text-sm leading-relaxed text-[#160B07]/80">
                    {t('pass.noPassDescription')}
                  </p>
                  {bundle.event.registration_status === 'open' && (
                    <Link
                      to="/register"
                      className="inline-flex min-h-[44px] items-center justify-center border border-[#D4AF37]/60 bg-[#450609] px-6 py-2.5 text-sm font-semibold text-[#FFF5DF] hover:bg-[#650E1B]"
                    >
                      {t('pass.newRegistrationBtn')}
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Secure Pass Recovery Panel */}
            <div className="no-print lg:col-span-5">
              <div className="border border-[#D4AF37]/70 bg-[#FFF5DF] p-6 shadow-xs sm:p-7">
                <div className="mb-2 flex items-center gap-2.5">
                  <KeyRound className="h-5 w-5 text-[#F58220]" aria-hidden="true" />
                  <h2 className="font-display devanagari-safe text-xl font-bold text-[#450609] sm:text-2xl">
                    {t('pass.recoverHeading')}
                  </h2>
                </div>

                <p className="mb-5 devanagari-safe text-xs leading-relaxed text-[#160B07]/80 sm:text-sm">
                  {t('pass.recoverDescription')}
                </p>

                {/* Verification Mode Switch */}
                <div
                  role="tablist"
                  className="mb-5 grid grid-cols-2 border border-[#D4AF37]/60 bg-[#FAF0D7] p-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={verifyMode === 'code'}
                    onClick={() => setVerifyMode('code')}
                    className={`cursor-pointer py-2 text-xs font-semibold transition-colors ${
                      verifyMode === 'code'
                        ? 'bg-[#450609] text-[#FFF5DF]'
                        : 'text-[#160B07] hover:text-[#450609]'
                    }`}
                  >
                    {t('pass.verifyByCode')}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={verifyMode === 'name'}
                    onClick={() => setVerifyMode('name')}
                    className={`cursor-pointer py-2 text-xs font-semibold transition-colors ${
                      verifyMode === 'name'
                        ? 'bg-[#450609] text-[#FFF5DF]'
                        : 'text-[#160B07] hover:text-[#450609]'
                    }`}
                  >
                    {t('pass.verifyByName')}
                  </button>
                </div>

                <form onSubmit={(e) => void handleRecoverSubmit(e)} className="space-y-4">
                  {recoverError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 border border-red-800/35 bg-red-50 px-3.5 py-2.5 text-xs text-red-900 sm:text-sm"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                      <span>{recoverError}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="rec-mobile"
                      className="block devanagari-safe text-xs font-semibold text-[#450609] sm:text-sm"
                    >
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
                      className="min-h-[44px] w-full border border-[#D4AF37] bg-white px-3 py-2 text-sm text-[#160B07]"
                    />
                  </div>

                  {verifyMode === 'code' ? (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="rec-code"
                        className="block devanagari-safe text-xs font-semibold text-[#450609] sm:text-sm"
                      >
                        {t('pass.regCodeLabel')}
                      </label>
                      <input
                        id="rec-code"
                        type="text"
                        required
                        value={registrationCode}
                        onChange={(e) => setRegistrationCode(e.target.value.toUpperCase())}
                        placeholder="SSNP-2027-A7K3M9"
                        className="min-h-[44px] w-full border border-[#D4AF37] bg-white px-3 py-2 font-mono text-sm uppercase text-[#160B07]"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="rec-name"
                        className="block devanagari-safe text-xs font-semibold text-[#450609] sm:text-sm"
                      >
                        {t('pass.fullNameLabel')}
                      </label>
                      <input
                        id="rec-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="min-h-[44px] w-full border border-[#D4AF37] bg-white px-3 py-2 text-sm text-[#160B07]"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="rec-pin"
                      className="block devanagari-safe text-xs font-semibold text-[#450609] sm:text-sm"
                    >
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
                      className="min-h-[44px] w-full border border-[#D4AF37] bg-white px-3 py-2 text-sm tracking-widest text-[#160B07]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={recovering}
                    className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 border border-[#D4AF37]/70 bg-[#450609] px-5 py-2.5 text-sm font-semibold text-[#FFF5DF] transition-colors hover:bg-[#650E1B] disabled:opacity-60"
                  >
                    <Search className="h-4 w-4 text-[#F58220]" aria-hidden="true" />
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
