import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  Lock,
  QrCode,
  WifiOff,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { RegistrationModal } from '../components/RegistrationModal';
import { RegistrationFormBody } from '../components/RegistrationFormBody';
import { SacredDivider, TempleCornerOrnament, TwentyOneEditionCrest } from '../components/SacredMotifs';
import { SeoHead } from '../components/SeoHead';
import { usePublicEvent } from '../context/EventContext';
import { formatEventDateDisplay } from '../lib/dateUtils';
import type { SupportedLanguage } from '../types/padayatra';

export const RegistrationPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle, loading } = usePublicEvent();
  const navigate = useNavigate();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';

  const [modalOpen, setModalOpen] = useState(false);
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
              {t('registration.formTitle')}
            </h1>
            <SacredDivider className="mx-auto my-4 w-36 text-[#D4AF37]" />
            <p className="devanagari-safe text-sm text-[#160B07]/80 sm:text-base">
              {t('registration.formSubtitle')}
            </p>

            {/* Event Title & Event Information Summary Card */}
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
                    <QrCode className="h-4 w-4" aria-hidden="true" />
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
              onSuccess={(pass) => navigate(`/pass/${pass.registrationCode}`)}
            />
          )}
        </div>
      </main>

      <Footer />
      <RegistrationModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};
