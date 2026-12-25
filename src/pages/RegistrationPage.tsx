import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  Download,
  Home,
  Info,
  Lock,
  Ticket,
  WifiOff,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { RegistrationModal } from '../components/RegistrationModal';
import { RegistrationFormBody } from '../components/RegistrationFormBody';
import { DigitalPassCard } from '../components/DigitalPassCard';
import { SacredDivider, TempleCornerOrnament, TwentyOneEditionCrest } from '../components/SacredMotifs';
import { SeoHead } from '../components/SeoHead';
import { usePublicEvent } from '../context/EventContext';
import { formatEventDateDisplay } from '../lib/dateUtils';
import { downloadDigitalPassPdf } from '../lib/passPdf';
import type { DigitalPassPayload } from '../types/database';
import type { SupportedLanguage } from '../types/padayatra';

export const RegistrationPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle, loading } = usePublicEvent();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';

  const [modalOpen, setModalOpen] = useState(false);
  const [submittedPass, setSubmittedPass] = useState<DigitalPassPayload | null>(null);
  const [downloadingPass, setDownloadingPass] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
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

  const regMode = bundle.event.registration_mode ?? 'CLOSED';
  const regStatus = bundle.event.registration_status;
  const isPublicLiveOpen = regStatus === 'open' && regMode === 'LIVE';
  const eventYear = lang === 'mr' ? bundle.event.edition_label_mr : bundle.event.edition_label_en;
  const eventTitle = lang === 'mr' ? bundle.event.title_mr : bundle.event.title_en;
  const organizerTitle =
    lang === 'mr' ? bundle.settings.organizer_name_mr : bundle.settings.organizer_name_en;
  const confirmedDateText =
    bundle.event.date_confirmed && bundle.event.event_date
      ? formatEventDateDisplay(
          bundle.event.event_date,
          lang,
          bundle.event.timezone || 'Asia/Kolkata'
        )?.combinedText ?? null
      : null;

  const handleOptionalDownload = async () => {
    if (!submittedPass) return;
    setDownloadingPass(true);
    setDownloadError(null);
    try {
      await downloadDigitalPassPdf(submittedPass, lang);
    } catch {
      setDownloadError(t('pass.pdfError'));
    } finally {
      setDownloadingPass(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF5DF] text-[#160B07]">
      <SeoHead
        title={`${t('registration.formTitle')} — ${organizerTitle}`}
        description={t('registration.formSubtitle')}
        canonicalPath="/register"
      />
      <Navbar onOpenRegistrationNotice={() => setModalOpen(true)} />

      <main className="temple-paper-surface flex-1 pt-24 pb-14 sm:pt-28 sm:pb-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-8">
          <div className="mb-10 text-center">
            <div className="mb-4 flex flex-col items-center gap-3">
              <TwentyOneEditionCrest
                className="h-24 w-24"
                label={lang === 'mr' ? '२१' : '21'}
                subLabel={lang === 'mr' ? 'वर्ष २१ वे' : '21st Edition'}
              />
              <p className="devanagari-safe text-xs font-bold uppercase tracking-widest text-[#9E3E00]">
                {organizerTitle} • {eventYear}
              </p>
              <span className="inline-flex items-center gap-1.5 border border-[#D4AF37] bg-[#450609] px-3.5 py-1 text-xs font-semibold text-[#FFF5DF]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#F58220]" aria-hidden="true" />
                <span>{t('registration.freeBadge')}</span>
              </span>
            </div>

            <h1 className="font-display devanagari-safe text-2xl font-bold text-[#450609] sm:text-4xl">
              {submittedPass ? t('registrationSuccess.pageHeading') : t('registration.formTitle')}
            </h1>
            <SacredDivider className="mx-auto my-4 w-36 text-[#D4AF37]" />
            {!submittedPass && (
              <p className="devanagari-safe text-sm text-[#160B07]/80 sm:text-base">
                {t('registration.formSubtitle')}
              </p>
            )}

            {/* Event Title & Event Information Summary Card */}
            {!submittedPass && (
              <div className="mx-auto mt-6 max-w-2xl border border-[#D4AF37]/50 bg-[#450609] px-5 py-4 text-left text-[#FFF5DF]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/30 pb-2.5">
                  <p className="font-display devanagari-safe text-sm font-bold text-[#D4AF37]">
                    {eventTitle}
                  </p>
                  <span className="devanagari-safe text-[11px] font-bold tracking-wider text-[#F58220]">
                    {t('registration.bannerMantra')}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-[#D4AF37]/85">{t('eventInfo.items.0.label')}</dt>
                    <dd className="mt-0.5 font-medium devanagari-safe text-[#FFF5DF]">
                      {confirmedDateText ?? t('registration.eventInfoDatePending')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#D4AF37]/85">{t('route.eyebrow')}</dt>
                    <dd className="mt-0.5 font-medium devanagari-safe text-[#FFF5DF]">
                      {t('registration.eventInfoRoute')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#D4AF37]/85">{t('eventInfo.scheduleTitle')}</dt>
                    <dd className="mt-0.5 font-medium devanagari-safe text-[#FFF5DF]">
                      {t('registration.eventInfoProgramme')}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>

          {!isOnline && (
            <div
              role="alert"
              className="mb-6 flex items-center gap-2 border border-amber-500 bg-amber-50 px-4 py-3 text-sm text-amber-950"
            >
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('common.offlineBanner')}</span>
            </div>
          )}

          {loading ? (
            <div className="border border-[#D4AF37]/50 bg-[#FAF0D7]/70 p-8 text-center text-sm text-[#650E1B]">
              {t('common.loading')}
            </div>
          ) : submittedPass ? (
            <div className="space-y-8">
              {/* Ceremonial Registration Success Summary Card */}
              <section
                role="status"
                className="relative border-2 border-[#D4AF37] bg-[#FAF0D7] p-6 text-center shadow-md sm:p-9"
              >
                <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-8 w-8 text-[#D4AF37]" />
                <TempleCornerOrnament className="pointer-events-none absolute bottom-2 right-2 h-8 w-8 rotate-180 text-[#D4AF37]" />

                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border-2 border-emerald-700/40 bg-emerald-50 text-emerald-800">
                  <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                </div>

                <h2 className="font-display devanagari-safe text-2xl font-bold text-[#450609] sm:text-3xl">
                  {t('registrationSuccess.title')}
                </h2>
                <p className="mx-auto mt-2 max-w-xl devanagari-safe text-sm leading-relaxed text-[#4D352B] sm:text-base">
                  {t('registrationSuccess.subtitle')}
                </p>

                <dl className="mx-auto mt-6 grid max-w-lg grid-cols-1 gap-4 border border-[#D4AF37]/60 bg-[#FFF5DF] p-5 text-left sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-[#9E3E00]">
                      {t('pass.nameLabel')}
                    </dt>
                    <dd className="mt-1 font-display devanagari-safe text-lg font-bold text-[#160B07]">
                      {submittedPass.participantName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-[#9E3E00]">
                      {t('pass.regIdLabel')}
                    </dt>
                    <dd className="mt-1 font-mono text-lg font-bold tracking-wider text-[#450609]">
                      {submittedPass.registrationCode}
                    </dd>
                  </div>
                </dl>

                <div className="mx-auto mt-5 flex max-w-xl items-start gap-2.5 border border-[#F58220]/70 bg-[#FFF8ED] px-4 py-3 text-left text-xs text-[#450609] sm:text-sm">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#9E3E00]" aria-hidden="true" />
                  <p className="devanagari-safe font-medium leading-relaxed">
                    {t('pass.optionalNotice')}
                  </p>
                </div>

                {downloadError && (
                  <div
                    role="alert"
                    className="mx-auto mt-4 max-w-md border border-red-700/40 bg-red-50 px-4 py-2.5 text-xs text-red-900"
                  >
                    {downloadError}
                  </div>
                )}

                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={downloadingPass}
                    onClick={() => void handleOptionalDownload()}
                    className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 border border-[#D4AF37] bg-[#450609] px-6 py-2.5 text-sm font-semibold text-[#FFF5DF] transition-colors hover:bg-[#650E1B] disabled:opacity-60"
                  >
                    <Download className="h-4 w-4 text-[#F58220]" aria-hidden="true" />
                    <span>
                      {downloadingPass
                        ? t('pass.downloadingPdf')
                        : t('registrationSuccess.downloadPassBtn')}
                    </span>
                  </button>

                  <Link
                    to="/"
                    className="inline-flex min-h-[46px] items-center gap-2 border border-[#D4AF37] bg-[#FFF5DF] px-6 py-2.5 text-sm font-semibold text-[#450609] transition-colors hover:bg-[#F6EBDA]"
                  >
                    <Home className="h-4 w-4 text-[#9E3E00]" aria-hidden="true" />
                    <span>{t('registrationSuccess.returnHomeBtn')}</span>
                  </Link>
                </div>

                <p className="mt-4 devanagari-safe text-xs text-[#650E1B]">
                  <Link to="/pass" className="underline underline-offset-4 hover:text-[#9E3E00]">
                    {t('registrationSuccess.recoverLaterNote')}
                  </Link>
                </p>
              </section>

              {/* Optional Confirmation Slip Preview & Print */}
              <DigitalPassCard pass={submittedPass} />
            </div>
          ) : !isPublicLiveOpen ? (
            <div className="relative border border-[#D4AF37]/60 bg-[#FFF5DF] p-8 text-center shadow-sm sm:p-10">
              <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-8 w-8 text-[#D4AF37]" />
              <TempleCornerOrnament className="pointer-events-none absolute bottom-2 right-2 h-8 w-8 rotate-180 text-[#D4AF37]" />
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37] bg-[#FAF0D7] text-[#450609]">
                {regStatus === 'closed' ? (
                  <Lock className="h-6 w-6" />
                ) : (
                  <CalendarClock className="h-6 w-6 text-[#9E3E00]" />
                )}
              </div>
              <h2 className="mb-3 font-display devanagari-safe text-2xl font-bold text-[#450609]">
                {regStatus === 'closed'
                  ? t('registration.closedTitle')
                  : t('registration.modalTitle')}
              </h2>
              <p className="mx-auto mb-6 max-w-xl devanagari-safe text-sm leading-relaxed text-[#160B07]/85 sm:text-base">
                {regStatus === 'closed'
                  ? t('registration.closedBody')
                  : t('registration.modalBody')}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {regStatus === 'closed' && (
                  <Link
                    to="/pass"
                    className="inline-flex min-h-[44px] items-center gap-2 bg-[#F58220] px-6 py-2.5 text-sm font-bold text-[#160B07] hover:bg-[#ff9438]"
                  >
                    <Ticket className="h-4 w-4" aria-hidden="true" />
                    <span>{t('hero.passCta')}</span>
                  </Link>
                )}
                <Link
                  to="/"
                  className="inline-flex min-h-[44px] items-center border border-[#D4AF37] bg-[#450609] px-6 py-2.5 text-sm font-semibold text-[#FFF5DF] hover:bg-[#650E1B]"
                >
                  {t('common.backToHome')}
                </Link>
              </div>
            </div>
          ) : (
            <RegistrationFormBody
              event={bundle.event}
              fields={bundle.registrationFields}
              sandboxMode={false}
              onSuccess={(pass) => setSubmittedPass(pass)}
            />
          )}
        </div>
      </main>

      <Footer />
      <RegistrationModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};
