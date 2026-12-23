import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, Calendar, MapPin, Ticket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { isSectionVisible, resolveEventAssets } from '../config/assets';
import { crestReveal, photoFrameReveal, sanctumReveal } from '../lib/motion';
import {
  SacredDivider,
  TempleCornerOrnament,
  ToranBorder,
  TwentyOneEditionCrest,
} from './SacredMotifs';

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
  const shouldReduceMotion = useReducedMotion();
  const lang = i18n.language === 'en' ? 'en' : 'mr';
  const isMarathi = lang === 'mr';
  const assets = resolveEventAssets(bundle.settings);
  const { event, settings } = bundle;

  const editionNumber = event.edition_number || 21;
  const numeral = isMarathi ? toDevanagariDigits(editionNumber) : String(editionNumber);
  const regStatus = event.registration_status;
  const showEmblem = isSectionVisible(settings, 'emblem');
  const triggerModal = onOpenRegistrationNotice ?? onOpenRegisterNotice ?? onOpenModal;

  const heroTitle = isMarathi
    ? event.title_mr || t('hero.title')
    : event.title_en || t('hero.title');
  const heroSubtitle = isMarathi
    ? event.tagline_mr || t('hero.subtitle')
    : event.tagline_en || t('hero.subtitle');
  const organizerLine = isMarathi
    ? settings.organizer_name_mr || t('hero.organizerLine')
    : settings.organizer_name_en || t('hero.organizerLine');
  const promoTagline =
    (isMarathi ? event.promo_tagline_mr : event.promo_tagline_en)?.trim() ||
    t('hero.promoTagline');

  const confirmedDateText =
    event.date_confirmed && event.event_date
      ? new Intl.DateTimeFormat(isMarathi ? 'mr-IN' : 'en-IN', {
          dateStyle: 'full',
          timeStyle: 'short',
          timeZone: event.timezone || 'Asia/Kolkata',
        }).format(new Date(event.event_date))
      : null;

  const startStop = bundle.routeStops.find((s) => s.stop_role === 'start');
  const destStop = bundle.routeStops.find((s) => s.stop_role === 'destination');

  const startEndpoint = isMarathi
    ? startStop?.title_mr || t('hero.startEndpoint')
    : startStop?.title_en || t('hero.startEndpoint');
  const destEndpoint = isMarathi
    ? destStop?.title_mr || t('hero.destEndpoint')
    : destStop?.title_en || t('hero.destEndpoint');

  return (
    <section
      id="home"
      className="relative flex min-h-[90vh] flex-col justify-center overflow-hidden bg-[#450609] pt-20 pb-0 text-[#FFF5DF] sm:pt-24"
    >
      {/* Rich Deep-Maroon Sanctum Lighting Layer */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 72% 44%, rgba(245, 130, 32, 0.14) 0%, rgba(101, 14, 27, 0.45) 45%, rgba(22, 11, 7, 0.72) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Restrained Temple Diya Light Motes */}
      <div
        className="pointer-events-none absolute inset-0 hidden sm:block motion-reduce:hidden"
        aria-hidden="true"
      >
        <span className="hero-ember left-[14%] top-[28%]" />
        <span className="hero-ember hero-ember-delay left-[62%] top-[22%]" />
        <span className="hero-ember hero-ember-slow left-[86%] top-[68%]" />
      </div>

      {/* Outer Architectural Gold Border Frame */}
      <div
        className="pointer-events-none absolute inset-2.5 border border-[#D4AF37]/25 sm:inset-5"
        aria-hidden="true"
      >
        <TempleCornerOrnament className="absolute -top-0.5 -left-0.5 h-8 w-8 text-[#D4AF37]/80 sm:h-10 sm:w-10" />
        <TempleCornerOrnament className="absolute -top-0.5 -right-0.5 h-8 w-8 rotate-90 text-[#D4AF37]/80 sm:h-10 sm:w-10" />
      </div>

      {/* Main Asymmetric Editorial Spread (Desktop split + Mobile priority order) */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-2 pb-10 sm:px-8 sm:pt-4 sm:pb-14 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-12">
          {/* LEFT HEADLINES & ACTIONS */}
          <motion.div
            variants={shouldReduceMotion ? undefined : sanctumReveal}
            initial={shouldReduceMotion ? undefined : 'hidden'}
            animate={shouldReduceMotion ? undefined : 'visible'}
            className="flex flex-col items-center text-center lg:col-span-7 lg:items-start lg:text-left"
          >
            {/* Chapter & Promotional Banner */}
            <div className="mb-3 flex flex-wrap items-center justify-center gap-2 lg:mb-4 lg:justify-start">
              <span className="chapter-kicker text-[#D4AF37]">{t('chapters.ch1')}</span>
              <span className="hidden text-[#D4AF37]/50 sm:inline" aria-hidden="true">
                •
              </span>
              <span className="border border-[#D4AF37]/50 bg-[#650E1B]/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFF5DF] sm:px-3 sm:py-1 sm:text-[11px]">
                {promoTagline}
              </span>
            </div>

            <p className="devanagari-safe text-xs font-semibold tracking-wide text-[#F58220] sm:text-base">
              {organizerLine}
            </p>

            <h1 className="mt-1.5 font-display devanagari-safe text-[1.75rem] font-bold leading-tight text-[#FFF5DF] sm:mt-2 sm:text-5xl xl:text-[3.85rem]">
              {heroTitle}
            </h1>

            {/* Mobile-only prominent Siddhivinayak arch & crest right below Event Title */}
            <div className="relative my-5 w-full max-w-[270px] lg:hidden">
              <div className="sanctum-arch-frame relative overflow-hidden border-2 border-[#D4AF37]/85 bg-[#160B07] p-1 shadow-xl">
                <div className="sanctum-arch-frame overflow-hidden border border-[#D4AF37]/35">
                  <img
                    src={assets.heroSiddhivinayak}
                    alt={t('hero.imageAlt')}
                    fetchPriority="high"
                    style={{ objectPosition: assets.heroFocalPoint }}
                    className="aspect-[5/4] w-full object-cover"
                  />
                </div>
              </div>
              {showEmblem && (
                <TwentyOneEditionCrest
                  className="absolute -bottom-3 -left-3 h-20 w-20 drop-shadow-md"
                  label={numeral}
                  lang={lang}
                />
              )}
            </div>

            <p className="mt-1 font-display devanagari-safe text-base font-medium text-[#D4AF37] sm:mt-3 sm:text-2xl">
              {t('hero.conceptLine')}
            </p>

            <SacredDivider
              variant="dark"
              className="my-3.5 w-36 text-[#D4AF37] sm:my-5 sm:w-44 lg:justify-start"
            />

            <p className="max-w-xl devanagari-safe text-sm leading-relaxed text-[#FFF5DF]/88 sm:text-base lg:text-lg">
              {heroSubtitle}
            </p>

            {/* Hairline Event Metadata & Endpoints Ledger */}
            <div className="mt-5 grid w-full max-w-2xl gap-2.5 border-y border-[#D4AF37]/35 bg-[#160B07]/50 px-3.5 py-3 text-left sm:mt-6 sm:grid-cols-2 sm:gap-3 sm:px-5 sm:py-3.5">
              <div className="flex items-start gap-2.5">
                <Calendar
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#F58220]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37] sm:text-[11px]">
                    {confirmedDateText
                      ? t('hero.confirmedDateBadge')
                      : t('countdown.confirmedDateLabel')}
                  </p>
                  <p className="mt-0.5 devanagari-safe text-xs font-medium text-[#FFF5DF] sm:text-sm">
                    {confirmedDateText
                      ? `${confirmedDateText} (${t('countdown.timezoneLabel')})`
                      : t('pass.dateTbd')}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 border-t border-[#D4AF37]/20 pt-2.5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F58220]" aria-hidden="true" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37] sm:text-[11px]">
                    {t('route.eyebrow')}
                  </p>
                  <p className="mt-0.5 devanagari-safe text-xs leading-snug text-[#FFF5DF] sm:text-sm">
                    {startEndpoint} → {destEndpoint}
                  </p>
                </div>
              </div>
            </div>

            {/* Primary & Secondary Action Bar */}
            <div className="mt-6 flex w-full flex-col items-center gap-3 sm:mt-7 sm:w-auto sm:flex-row lg:items-center">
              {regStatus === 'open' ? (
                <Link
                  to="/register"
                  className="inline-flex min-h-[48px] w-full items-center justify-center bg-[#F58220] px-7 py-3 text-sm font-bold text-[#160B07] transition-colors hover:bg-[#ff9438] sm:w-auto"
                >
                  {t('hero.openCta')}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={triggerModal}
                  className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center border border-[#D4AF37] bg-[#650E1B] px-7 py-3 text-sm font-bold text-[#FFF5DF] transition-colors hover:border-[#F58220] hover:bg-[#7A1322] sm:w-auto"
                >
                  {regStatus === 'closed' ? t('hero.closedCta') : t('hero.primaryCta')}
                </button>
              )}

              <a
                href="#about"
                className="inline-flex min-h-[48px] w-full items-center justify-center border border-[#D4AF37]/55 bg-transparent px-6 py-3 text-sm font-semibold text-[#FFF5DF] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37]/10 sm:w-auto"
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
          </motion.div>

          {/* DESKTOP RIGHT: Arch-Framed Shri Siddhivinayak Photography + Signature 21st Emblem */}
          <motion.div
            variants={shouldReduceMotion ? undefined : photoFrameReveal}
            initial={shouldReduceMotion ? undefined : 'hidden'}
            animate={shouldReduceMotion ? undefined : 'visible'}
            className="relative hidden lg:col-span-5 lg:block"
          >
            <div className="relative p-3">
              <div className="sanctum-arch-frame relative overflow-hidden border-2 border-[#D4AF37]/80 bg-[#160B07] p-1.5 shadow-2xl">
                <div className="sanctum-arch-frame overflow-hidden border border-[#D4AF37]/35">
                  <img
                    src={assets.heroSiddhivinayak}
                    alt={t('hero.imageAlt')}
                    fetchPriority="high"
                    style={{ objectPosition: assets.heroFocalPoint }}
                    className="aspect-[4/4.6] w-full object-cover transition-transform duration-700"
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
                    style={{
                      background:
                        'linear-gradient(180deg, transparent 0%, rgba(22,11,7,0.72) 100%)',
                    }}
                    aria-hidden="true"
                  />
                </div>
              </div>

              {showEmblem && (
                <motion.div
                  variants={shouldReduceMotion ? undefined : crestReveal}
                  initial={shouldReduceMotion ? undefined : 'hidden'}
                  animate={shouldReduceMotion ? undefined : 'visible'}
                >
                  <TwentyOneEditionCrest
                    className="absolute -bottom-4 -left-8 h-32 w-32 drop-shadow-xl"
                    label={numeral}
                    lang={lang}
                  />
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Quiet Scroll Invitation */}
        <div className="mt-6 flex justify-center lg:mt-4">
          <a
            href="#legacy"
            aria-label={t('hero.scrollIndicator')}
            className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium tracking-wider text-[#D4AF37]/85 transition-colors hover:text-[#FFF5DF]"
          >
            <span>{t('hero.scrollIndicator')}</span>
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Traditional Maharashtrian Scalloped Toran Threshold */}
      <ToranBorder className="relative z-10 opacity-75" />
    </section>
  );
};
