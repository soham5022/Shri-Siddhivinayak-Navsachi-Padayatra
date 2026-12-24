import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Clock, MapPin, Ticket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { resolveEventAssets } from '../config/assets';
import { formatEventDateDisplay } from '../lib/dateUtils';
import { SacredDivider, TwentyOneEditionCrest } from './SacredMotifs';

export interface HeroSectionProps {
  onOpenModal?: () => void;
  onOpenRegisterNotice?: () => void;
  onOpenRegistrationNotice?: () => void;
}

const toDevanagariDigits = (val: number): string =>
  String(val).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)] ?? d);

export const HeroSection: React.FC<HeroSectionProps> = ({
  onOpenModal,
  onOpenRegisterNotice,
  onOpenRegistrationNotice,
}) => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const isMarathi = i18n.language !== 'en';
  const assets = resolveEventAssets(bundle.settings);
  const { event, settings } = bundle;

  const editionNumber = event.edition_number || 21;
  const numeral = isMarathi ? toDevanagariDigits(editionNumber) : String(editionNumber);
  const isPublicLiveOpen =
    event.registration_status === 'open' && (event.registration_mode ?? 'CLOSED') === 'LIVE';
  const regStatus = isPublicLiveOpen
    ? 'open'
    : event.registration_status === 'closed'
      ? 'closed'
      : 'coming_soon';
  const triggerModal =
    onOpenRegistrationNotice ?? onOpenRegisterNotice ?? onOpenModal;

  const heroTitle = isMarathi ? event.title_mr || t('hero.title') : event.title_en || t('hero.title');
  const heroSubtitle = isMarathi
    ? event.tagline_mr || t('hero.subtitle')
    : event.tagline_en || t('hero.subtitle');
  const organizerLine = isMarathi
    ? settings.organizer_name_mr || t('hero.organizerLine')
    : settings.organizer_name_en || t('hero.organizerLine');
  const promoTagline =
    (isMarathi ? event.promo_tagline_mr : event.promo_tagline_en)?.trim() || t('hero.promoTagline');

  const formattedSchedule =
    event.date_confirmed && event.event_date
      ? formatEventDateDisplay(
        event.event_date,
        isMarathi ? 'mr' : 'en',
        event.timezone || 'Asia/Kolkata'
      )
      : null;

  const startStop = bundle.routeStops.find((s) => s.stop_role === 'start');
  const destStop = bundle.routeStops.find((s) => s.stop_role === 'destination');

  const startEndpoint = isMarathi
    ? startStop?.title_mr || t('hero.startEndpoint')
    : startStop?.title_en || t('hero.startEndpoint');
  const destEndpoint = isMarathi
    ? destStop?.title_mr || t('hero.destEndpoint')
    : destStop?.title_en || t('hero.destEndpoint');

  const focalPoint = assets.heroFocalPoint || 'center 42%';

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-[#160B07] pt-16 text-[#FFF5DF] sm:pt-[68px]"
    >
      <div className="relative mx-auto w-full lg:flex lg:min-h-[calc(100vh-68px)] lg:flex-col lg:justify-between">
        {/* Official Sanctum Backdrop — Bappa Murti Centered & Unobstructed */}
        <div className="relative aspect-[16/9] max-h-[60vh] w-full overflow-hidden lg:absolute lg:inset-0 lg:aspect-auto lg:max-h-none">
          <img
            src={assets.heroSiddhivinayak}
            alt={t('hero.imageAlt')}
            width={1672}
            height={941}
            fetchPriority="high"
            className="h-full w-full object-cover"
            style={{ objectPosition: focalPoint }}
          />
          {/* Minimal top edge vignette strictly behind header transition */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-16 lg:h-24"
            style={{
              background:
                'linear-gradient(180deg, rgba(22,11,7,0.52) 0%, rgba(22,11,7,0) 100%)',
            }}
            aria-hidden="true"
          />
          {/* Localized bottom gradient strictly behind the lower text plinth — never darkens the deity */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 lg:h-[52%]"
            style={{
              background:
                'linear-gradient(0deg, #160B07 0%, rgba(22,11,7,0.94) 30%, rgba(69,6,9,0.72) 56%, rgba(22,11,7,0) 100%)',
            }}
            aria-hidden="true"
          />
        </div>

        {/* Promotional Identity Ribbon (Single responsive node — clear of Bappa murti) */}
        <div className="relative z-10 flex w-full flex-wrap items-center justify-center gap-2 border-b border-[#D4AF37]/20 bg-[#160B07] px-4 py-2.5 text-center lg:border-b-0 lg:bg-transparent lg:justify-between lg:px-6 lg:py-0 lg:pt-5 xl:px-12">
          <p className="inline-flex items-center border border-[#D4AF37]/60 bg-[#450609]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#D4AF37] lg:px-3.5 lg:text-[11px] lg:tracking-[0.18em]">
            {promoTagline}
          </p>
        </div>

        {/* Lower Sanctuary Typography & CTA Plinth */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto w-full max-w-7xl border-t border-[#D4AF37]/30 bg-[#160B07] px-4 py-6 sm:px-6 sm:py-8 lg:mt-auto lg:border-t-0 lg:bg-transparent lg:px-10 lg:pb-10 lg:pt-36"
        >

          <div className="grid items-end gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="flex flex-col items-center text-center lg:col-span-7 lg:flex-row lg:items-center lg:gap-6 lg:text-left">
              <TwentyOneEditionCrest
                className="mb-3 h-20 w-20 shrink-0 sm:h-24 sm:w-24 lg:mb-0"
                label={numeral}
                subLabel={t('legacy.emblemSub')}
              />

              <div className="min-w-0">
                <p className="inline-flex items-center border border-[#D4AF37]/50 bg-[#450609]/85 px-3 py-1 devanagari-safe text-xs font-bold tracking-wide text-[#F5D06F] sm:text-sm">
                  {organizerLine}
                </p>
                <h1 className="mt-2 font-display devanagari-safe text-2xl font-bold leading-tight text-[#FFF5DF] sm:text-4xl lg:text-[2.65rem] xl:text-5xl">
                  {heroTitle}
                </h1>
                <p className="mt-1.5 font-display devanagari-safe text-base font-medium text-[#D4AF37] sm:text-xl">
                  {t('hero.editionSubtitle')}
                </p>
                <SacredDivider className="mx-auto my-3 w-36 text-[#D4AF37] lg:mx-0" />
                <p className="devanagari-safe text-sm leading-relaxed text-[#FFF5DF]/90 sm:text-base">
                  {heroSubtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-4 lg:col-span-5">
              <div className="grid gap-2.5 border border-[#D4AF37]/45 bg-[#450609]/90 p-3.5 text-left sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#F58220]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37]">
                      {formattedSchedule
                        ? t('hero.confirmedDateBadge')
                        : t('hero.dateStatusLabel')}
                    </p>
                    <p className="mt-0.5 devanagari-safe text-xs font-semibold text-[#FFF5DF]">
                      {formattedSchedule ? formattedSchedule.dateText : t('pass.dateTbd')}
                    </p>
                    {formattedSchedule && (
                      <p className="mt-0.5 flex items-center gap-1 devanagari-safe text-[11px] font-medium text-[#F58220]">
                        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{formattedSchedule.timeText}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5 sm:border-l sm:border-[#D4AF37]/25 sm:pl-3 lg:border-l-0 lg:border-t lg:border-[#D4AF37]/25 lg:pl-0 lg:pt-2 xl:border-l xl:border-t-0 xl:pl-3 xl:pt-0">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F58220]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37]">
                      {t('route.eyebrow')}
                    </p>
                    <p className="mt-0.5 devanagari-safe text-xs leading-snug text-[#FFF5DF]">
                      {startEndpoint} → {destEndpoint}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap lg:justify-end">
                {regStatus === 'open' ? (
                  <Link
                    to="/register"
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center bg-[#F58220] px-5 py-2.5 text-sm font-bold text-[#160B07] transition-colors hover:bg-[#ff9438] sm:flex-none"
                  >
                    {t('hero.openCta')}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={triggerModal}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center border border-[#D4AF37] bg-[#650E1B] px-5 py-2.5 text-sm font-bold text-[#FFF5DF] transition-colors hover:border-[#F58220] hover:bg-[#7A1322] cursor-pointer sm:flex-none"
                  >
                    {regStatus === 'closed' ? t('hero.closedCta') : t('hero.primaryCta')}
                  </button>
                )}

                <a
                  href="#about"
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center border border-[#D4AF37]/60 bg-transparent px-4 py-2.5 text-sm font-semibold text-[#FFF5DF] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37]/10 sm:flex-none"
                >
                  {t('hero.secondaryCta')}
                </a>

                <Link
                  to="/pass"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#D4AF37] underline-offset-4 hover:underline"
                >
                  <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('hero.passCta')}</span>
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
