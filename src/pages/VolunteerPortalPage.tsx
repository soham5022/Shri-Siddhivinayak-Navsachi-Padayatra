import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  LogOut,
  QrCode,
  RefreshCw,
  Search,
  Ticket,
  UserCheck,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { QrCameraScanner } from '../components/QrCameraScanner';
import { SacredKalashCrest } from '../components/SacredMotifs';
import { SeoHead } from '../components/SeoHead';
import { useAuth } from '../context/AuthContext';
import {
  fetchMyVolunteerActivity,
  fetchVolunteerEvents,
  performVolunteerScanAction,
} from '../services/volunteerService';
import type { EventEdition, VolunteerVerificationResult } from '../types/database';
import type { SupportedLanguage } from '../types/padayatra';

export const VolunteerPortalPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { session, user, profile, isAdmin, sessionExpired, signOut } = useAuth();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const [events, setEvents] = useState<EventEdition[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [inputMode, setInputMode] = useState<'camera' | 'manual'>('camera');
  const [cameraActive, setCameraActive] = useState(true);
  const [manualCode, setManualCode] = useState('');
  const [lastScannedPayload, setLastScannedPayload] = useState<string | null>(null);
  const [verification, setVerification] = useState<VolunteerVerificationResult | null>(null);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [activity, setActivity] = useState({ checkInsCount: 0, badgesCount: 0, couponsCount: 0 });

  useEffect(() => {
    void fetchVolunteerEvents().then((list) => {
      setEvents(list);
      const current = list.find((e) => e.is_current) ?? list[0];
      if (current) setSelectedEventId(current.id);
    });
  }, []);

  const refreshActivity = useCallback(async () => {
    if (!selectedEventId || !user) return;
    const stats = await fetchMyVolunteerActivity(selectedEventId, user.id);
    setActivity(stats);
  }, [selectedEventId, user]);

  useEffect(() => {
    void refreshActivity();
  }, [refreshActivity]);

  const handleVerifyPayload = useCallback(
    async (payload: string, isManual = false) => {
      if (!selectedEventId || !session?.access_token) return;
      setFeedbackError(null);
      setFeedbackSuccess(null);
      setLoadingAction('verify');

      try {
        const res = await performVolunteerScanAction({
          action: 'verify',
          eventId: selectedEventId,
          qrPayload: isManual ? undefined : payload,
          registrationCode: isManual ? payload : undefined,
          accessToken: session.access_token,
        });

        if (res.errorCode || !res.data?.verification) {
          setVerification(null);
          if (res.errorCode === 'UNAUTHORIZED') {
            setAuthError(true);
          }
          setFeedbackError(
            t(`volunteer.errors.${res.errorCode}`, {
              defaultValue: t('volunteer.errors.PASS_NOT_FOUND'),
            })
          );
          return;
        }

        setLastScannedPayload(isManual ? null : payload);
        setVerification(res.data.verification);
        setCameraActive(false);
      } finally {
        setLoadingAction(null);
      }
    },
    [selectedEventId, session?.access_token, t]
  );

  const handleOperationalAction = async (
    action: 'checkin' | 'distribute_badge' | 'distribute_coupon'
  ) => {
    if (!verification || !selectedEventId || !session?.access_token) return;
    setFeedbackError(null);
    setFeedbackSuccess(null);
    setLoadingAction(action);

    try {
      const res = await performVolunteerScanAction({
        action,
        eventId: selectedEventId,
        qrPayload: lastScannedPayload ?? undefined,
        registrationCode: lastScannedPayload ? undefined : verification.registrationCode,
        checkpointName: profile?.assigned_checkpoint ?? undefined,
        accessToken: session.access_token,
      });

      if (res.data?.verification) {
        setVerification(res.data.verification);
      }

      if (res.errorCode) {
        if (res.errorCode === 'UNAUTHORIZED') {
          setAuthError(true);
        }
        setFeedbackError(
          t(`volunteer.errors.${res.errorCode}`, {
            defaultValue: res.errorCode,
          })
        );
        return;
      }

      setFeedbackSuccess(
        action === 'checkin'
          ? t('volunteer.alreadyCheckedIn')
          : action === 'distribute_badge'
          ? t('volunteer.alreadyBadge')
          : t('volunteer.alreadyCoupon')
      );
      void refreshActivity();
    } finally {
      setLoadingAction(null);
    }
  };

  const resetScanner = () => {
    setVerification(null);
    setLastScannedPayload(null);
    setFeedbackError(null);
    setFeedbackSuccess(null);
    setManualCode('');
    setInputMode('camera');
    setCameraActive(true);
  };

  return (
    <div className="min-h-screen bg-[#FFF8ED] text-[#302018] flex flex-col">
      <SeoHead noindex canonicalPath="/volunteer" />
      {/* Compact Staff Header */}
      <header className="sticky top-0 z-30 bg-[#650E1B] text-[#FFF8ED] border-b-2 border-[#C9A24D] px-4 py-3">
        <div className="mx-auto max-w-4xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <SacredKalashCrest className="h-8 w-8 shrink-0" />
            <div>
              <h1 className="font-display devanagari-safe text-base sm:text-lg font-semibold leading-tight">
                {t('volunteer.portalTitle')}
              </h1>
              <p className="text-[11px] text-[#C9A24D]">
                {profile?.full_name} {profile?.assigned_checkpoint ? `• ${profile.assigned_checkpoint}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void i18n.changeLanguage(lang === 'mr' ? 'en' : 'mr')}
              className="border border-[#C9A24D]/60 bg-[#440710] px-2.5 py-1.5 text-xs font-semibold text-[#FFF8ED] cursor-pointer"
            >
              {lang === 'mr' ? 'EN' : 'मराठी'}
            </button>

            {isAdmin && (
              <Link
                to="/admin"
                className="border border-[#C9A24D]/60 bg-[#440710] px-3 py-1.5 text-xs font-medium text-[#C9A24D]"
              >
                {t('volunteer.adminLink')}
              </Link>
            )}

            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1 border border-[#C9A24D]/50 px-2.5 py-1.5 text-xs text-[#FFF8ED] hover:bg-[#440710] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t('auth.signOut')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-6 space-y-6">
        {!isOnline && (
          <div
            role="alert"
            className="flex items-center gap-2 border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('common.offlineBanner')}</span>
          </div>
        )}

        {(sessionExpired || authError) && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
          >
            <span>{t('auth.sessionExpired')}</span>
            <Link to="/login" className="underline font-semibold">
              {t('auth.signInBtn')}
            </Link>
          </div>
        )}

        {/* Edition Selector & Personal Activity Counters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label htmlFor="vol-edition" className="block text-xs font-semibold text-[#5C463B] mb-1">
              {t('volunteer.selectEdition')}
            </label>
            <select
              id="vol-edition"
              value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                setVerification(null);
              }}
              className="w-full min-h-[42px] border border-[#C9A24D] bg-white px-3 text-sm font-medium text-[#302018]"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {lang === 'mr' ? `${ev.title_mr} (${ev.edition_label_mr})` : `${ev.title_en} (${ev.edition_label_en})`}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="border border-[#C9A24D]/60 bg-[#F6EBDA] p-2">
              <div className="text-lg font-bold text-[#650E1B]">{activity.checkInsCount}</div>
              <div className="text-[11px] text-[#5C463B]">{t('volunteer.myCheckIns')}</div>
            </div>
            <div className="border border-[#C9A24D]/60 bg-[#F6EBDA] p-2">
              <div className="text-lg font-bold text-[#650E1B]">{activity.badgesCount}</div>
              <div className="text-[11px] text-[#5C463B]">{t('volunteer.myBadges')}</div>
            </div>
            <div className="border border-[#C9A24D]/60 bg-[#F6EBDA] p-2">
              <div className="text-lg font-bold text-[#650E1B]">{activity.couponsCount}</div>
              <div className="text-[11px] text-[#5C463B]">{t('volunteer.myCoupons')}</div>
            </div>
          </div>
        </div>

        {/* Scanner Mode Toggle */}
        {!verification && (
          <div className="border border-[#C9A24D]/70 bg-[#FFF8ED] p-4 sm:p-6 shadow-xs space-y-5">
            <div className="grid grid-cols-2 border border-[#C9A24D]/60 bg-[#F6EBDA] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setInputMode('camera');
                  setCameraActive(true);
                }}
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold cursor-pointer ${
                  inputMode === 'camera' ? 'bg-[#650E1B] text-[#FFF8ED]' : 'text-[#302018]'
                }`}
              >
                <QrCode className="h-4 w-4" aria-hidden="true" />
                <span>{t('volunteer.cameraTab')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputMode('manual');
                  setCameraActive(false);
                }}
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold cursor-pointer ${
                  inputMode === 'manual' ? 'bg-[#650E1B] text-[#FFF8ED]' : 'text-[#302018]'
                }`}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{t('volunteer.manualTab')}</span>
              </button>
            </div>

            {inputMode === 'camera' ? (
              <QrCameraScanner
                active={cameraActive}
                busy={loadingAction !== null}
                onToggleCamera={setCameraActive}
                onScan={(payload) => void handleVerifyPayload(payload, false)}
              />
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleVerifyPayload(manualCode.trim().toUpperCase(), true);
                }}
                className="space-y-4 py-4"
              >
                <div>
                  <label htmlFor="manual-reg-code" className="block text-sm font-semibold text-[#302018] mb-1.5">
                    {t('volunteer.manualCodeLabel')}
                  </label>
                  <input
                    id="manual-reg-code"
                    type="text"
                    required
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                    placeholder={t('volunteer.manualCodePlaceholder')}
                    className="w-full min-h-[48px] border border-[#C9A24D] bg-white px-4 py-2 font-mono text-base uppercase text-[#302018]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!selectedEventId || loadingAction === 'verify'}
                  className="w-full min-h-[48px] bg-[#650E1B] text-[#FFF8ED] font-semibold text-sm border border-[#C9A24D]/70 hover:bg-[#440710] disabled:opacity-55 cursor-pointer"
                >
                  {loadingAction === 'verify' ? t('volunteer.verifying') : t('volunteer.verifyBtn')}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Feedback Banners */}
        {feedbackError && (
          <div
            role="alert"
            className="flex items-start gap-3 border-2 border-red-700 bg-red-50 p-4 text-sm font-medium text-red-900"
          >
            <AlertTriangle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{feedbackError}</span>
          </div>
        )}

        {feedbackSuccess && (
          <div
            role="status"
            className="flex items-start gap-3 border-2 border-emerald-700 bg-emerald-50 p-4 text-sm font-medium text-emerald-900"
          >
            <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{feedbackSuccess}</span>
          </div>
        )}

        {/* Verification Result & Action Card */}
        {verification && (
          <section className="border-2 border-[#C9A24D] bg-[#FFF8ED] p-5 sm:p-7 shadow-md space-y-5">
            <div
              className={`flex items-center gap-3 p-3.5 border ${
                verification.participantStatus === 'confirmed' && verification.passStatus === 'active'
                  ? 'border-emerald-700/40 bg-emerald-50 text-emerald-950'
                  : 'border-red-700/40 bg-red-50 text-red-950'
              }`}
            >
              {verification.participantStatus === 'confirmed' && verification.passStatus === 'active' ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-700 shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="h-6 w-6 text-red-700 shrink-0" aria-hidden="true" />
              )}
              <div>
                <p className="text-sm font-bold">
                  {verification.participantStatus === 'confirmed' && verification.passStatus === 'active'
                    ? t('volunteer.statusValid')
                    : t('volunteer.statusNotEligible')}
                </p>
                <p className="text-xs opacity-80 font-mono">{verification.registrationCode}</p>
              </div>
            </div>

            <div className="bg-[#F6EBDA] border border-[#C9A24D]/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C463B]">
                {t('pass.nameLabel')}
              </p>
              <p className="font-display devanagari-safe text-2xl font-bold text-[#650E1B] mt-0.5">
                {verification.fullName}
              </p>
            </div>

            {/* Large Mobile-Friendly One-Tap Action Buttons */}
            <div className="space-y-3">
              <button
                type="button"
                disabled={
                  verification.checkedIn ||
                  loadingAction !== null ||
                  verification.participantStatus !== 'confirmed' ||
                  verification.passStatus !== 'active'
                }
                onClick={() => void handleOperationalAction('checkin')}
                className={`w-full min-h-[54px] px-5 py-3 flex items-center justify-between text-left font-semibold text-base border transition-colors ${
                  verification.checkedIn
                    ? 'border-emerald-700/40 bg-emerald-100 text-emerald-950 cursor-not-allowed'
                    : 'border-[#650E1B] bg-[#650E1B] text-[#FFF8ED] hover:bg-[#440710] cursor-pointer disabled:opacity-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <UserCheck className="h-5 w-5" aria-hidden="true" />
                  <span>
                    {verification.checkedIn ? t('volunteer.alreadyCheckedIn') : t('volunteer.checkInBtn')}
                  </span>
                </span>
                {verification.checkedInAt && (
                  <span className="text-xs font-normal">
                    {new Date(verification.checkedInAt).toLocaleTimeString()}
                  </span>
                )}
              </button>

              {verification.badgeEnabled && (
                <button
                  type="button"
                  disabled={
                    verification.badgeDistributed ||
                    loadingAction !== null ||
                    verification.participantStatus !== 'confirmed' ||
                    verification.passStatus !== 'active'
                  }
                  onClick={() => void handleOperationalAction('distribute_badge')}
                  className={`w-full min-h-[52px] px-5 py-3 flex items-center justify-between text-left font-semibold text-sm sm:text-base border transition-colors ${
                    verification.badgeDistributed
                      ? 'border-emerald-700/40 bg-emerald-100 text-emerald-950 cursor-not-allowed'
                      : 'border-[#C95B10] bg-[#E87524] text-[#302018] hover:bg-[#f08437] cursor-pointer disabled:opacity-50'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Award className="h-5 w-5" aria-hidden="true" />
                    <span>
                      {verification.badgeDistributed
                        ? t('volunteer.alreadyBadge')
                        : t('volunteer.badgeBtn')}
                    </span>
                  </span>
                  {verification.badgeDistributedAt && (
                    <span className="text-xs font-normal">
                      {new Date(verification.badgeDistributedAt).toLocaleTimeString()}
                    </span>
                  )}
                </button>
              )}

              {verification.couponEnabled && (
                <button
                  type="button"
                  disabled={
                    verification.couponDistributed ||
                    loadingAction !== null ||
                    verification.participantStatus !== 'confirmed' ||
                    verification.passStatus !== 'active'
                  }
                  onClick={() => void handleOperationalAction('distribute_coupon')}
                  className={`w-full min-h-[52px] px-5 py-3 flex items-center justify-between text-left font-semibold text-sm sm:text-base border transition-colors ${
                    verification.couponDistributed
                      ? 'border-emerald-700/40 bg-emerald-100 text-emerald-950 cursor-not-allowed'
                      : 'border-[#C9A24D] bg-[#F6EBDA] text-[#650E1B] hover:bg-[#efdec4] cursor-pointer disabled:opacity-50'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Ticket className="h-5 w-5" aria-hidden="true" />
                    <span>
                      {verification.couponDistributed
                        ? t('volunteer.alreadyCoupon')
                        : t('volunteer.couponBtn')}
                    </span>
                  </span>
                  {verification.couponDistributedAt && (
                    <span className="text-xs font-normal">
                      {new Date(verification.couponDistributedAt).toLocaleTimeString()}
                    </span>
                  )}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={resetScanner}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 border border-[#C9A24D] bg-white px-4 py-2 text-sm font-semibold text-[#650E1B] hover:bg-[#F6EBDA] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{t('volunteer.scanNext')}</span>
            </button>
          </section>
        )}

        <p className="mt-4 text-center devanagari-safe text-xs text-[#650E1B]/80">
          {t('volunteer.spiritualOpennessNote')}
        </p>
      </main>
    </div>
  );
};
