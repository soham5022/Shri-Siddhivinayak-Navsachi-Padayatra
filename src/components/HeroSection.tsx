import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDown, Calendar, MapPin, Ticket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { resolveEventAssets } from '../config/assets';
import { SacredDivider, TempleCornerOrnament, TwentyOneEditionCrest } from './SacredMotifs';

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
  const regStatus = event.registration_status;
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
      className="relative flex min-h-[92vh] items-center justify-center overflow-hidden bg-black pt-24 pb-14 text-[#FFF5DF] sm:pt-28 sm:pb-20"
    >
      {/* Authentic Sanctum Backdrop Image + Clear Black-Transparent Scrim */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src={assets.heroSiddhivinayak}
          alt={t('hero.imageAlt')}
          fetchPriority="high"
          className="h-full w-full object-cover object-[76%_center] opacity-90 sm:object-[72%_center]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.60) 0%, rgba(0,0,0,0.34) 46%, rgba(0,0,0,0.80) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.12) 55%, rgba(0,0,0,0.52) 100%)',
          }}
        />
      </div>

      {/* Subtle Minimal Temple Ember Particles (disabled automatically on reduced motion) */}
      <div
        className="pointer-events-none absolute inset-0 hidden sm:block motion-reduce:hidden"
        aria-hidden="true"
      >
        <span className="hero-ember left-[16%] top-[32%]" />
        <span className="hero-ember hero-ember-delay left-[82%] top-[28%]" />
        <span className="hero-ember hero-ember-slow left-[26%] top-[68%]" />
        <span className="hero-ember left-[74%] top-[72%]" />
      </div>

      {/* Temple Gold Inner Architectural Border Frame */}
      <div
        className="pointer-events-none absolute inset-3 border border-[#D4AF37]/30 sm:inset-6"
        aria-hidden="true"
      >
        <TempleCornerOrnament className="absolute -top-0.5 -left-0.5 h-10 w-10 text-[#D4AF37]" />
        <TempleCornerOrnament className="absolute -top-0.5 -right-0.5 h-10 w-10 rotate-90 text-[#D4AF37]" />
        <TempleCornerOrnament className="absolute -bottom-0.5 -right-0.5 h-10 w-10 rotate-180 text-[#D4AF37]" />
        <TempleCornerOrnament className="absolute -bottom-0.5 -left-0.5 h-10 w-10 -rotate-90 text-[#D4AF37]" />
      </div>

      {/* Center Devotional Content */}
      <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center"
        >
          {/* Organizer Promotional Tagline */}
          <p className="mb-4 inline-flex items-center border border-[#D4AF37]/50 bg-[#650E1B]/75 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-[#D4AF37]">
            {promoTagline}
          </p>

          {/* 21st Edition Golden Emblem */}
          <TwentyOneEditionCrest
            className="mb-5 h-24 w-24 sm:h-28 sm:w-28"
            label={numeral}
            subLabel={t('legacy.emblemSub')}
          />

          <p className="devanagari-safe text-sm font-semibold tracking-wide text-[#F58220] sm:text-base">
            {organizerLine}
          </p>

          <h1 className="mt-2 font-display devanagari-safe text-3xl font-bold leading-tight text-[#FFF5DF] sm:text-5xl lg:text-6xl">
            {heroTitle}
          </h1>

          <p className="mt-3 font-display devanagari-safe text-lg font-medium text-[#D4AF37] sm:text-2xl">
            {t('hero.editionSubtitle')}
          </p>

          <SacredDivider className="my-5 w-48 text-[#D4AF37]" />

          <p className="max-w-2xl devanagari-safe text-base leading-relaxed text-[#FFF5DF]/90 sm:text-lg">
            {heroSubtitle}
          </p>

          {/* Journey Endpoints & Confirmed Date Bar */}
          <div className="mt-7 grid w-full max-w-3xl gap-3 border border-[#D4AF37]/45 bg-black/60 px-4 py-3.5 text-left backdrop-blur-xs sm:grid-cols-2 sm:px-6">
            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#F58220]" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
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

            <div className="flex items-start gap-2.5 sm:border-l sm:border-[#D4AF37]/25 sm:pl-5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F58220]" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
                  {t('route.eyebrow')}
                </p>
                <p className="mt-0.5 devanagari-safe text-xs leading-snug text-[#FFF5DF] sm:text-sm">
                  {startEndpoint} → {destEndpoint}
                </p>
              </div>
            </div>
          </div>

          {/* Primary & Secondary CTAs */}
          <div className="mt-8 flex w-full flex-col items-center justify-center gap-3.5 sm:w-auto sm:flex-row">
            {regStatus === 'open' ? (
              <Link
                to="/register"
                className="inline-flex min-h-[48px] w-full items-center justify-center bg-[#F58220] px-7 py-3 text-sm font-bold text-[#160B07] transition-colors hover:bg-[#ff9438] focus-visible:outline-2 focus-visible:outline-[#FFF5DF] sm:w-auto"
              >
                {t('hero.openCta')}
              </Link>
            ) : (
              <button
                type="button"
                onClick={triggerModal}
                className="inline-flex min-h-[48px] w-full items-center justify-center border border-[#D4AF37] bg-[#650E1B] px-7 py-3 text-sm font-bold text-[#FFF5DF] transition-colors hover:border-[#F58220] hover:bg-[#7A1322] focus-visible:outline-2 focus-visible:outline-[#D4AF37] sm:w-auto"
              >
                {regStatus === 'closed' ? t('hero.closedCta') : t('hero.primaryCta')}
              </button>
            )}

            <a
              href="#about"
              className="inline-flex min-h-[48px] w-full items-center justify-center border border-[#D4AF37]/60 bg-transparent px-7 py-3 text-sm font-semibold text-[#FFF5DF] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37]/10 sm:w-auto"
            >
              {t('hero.secondaryCta')}
            </a>

            <Link
              to="/pass"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-[#D4AF37] underline-offset-4 hover:underline"
            >
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('hero.passCta')}</span>
            </Link>
          </div>

          <a
            href="#legacy"
            aria-label={t('hero.scrollIndicator')}
            className="mt-8 inline-flex flex-col items-center gap-1 text-xs text-[#D4AF37]/80 transition-colors hover:text-[#D4AF37]"
          >
            <span>{t('hero.scrollIndicator')}</span>
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
        </motion.div>
      </div>
    </section>
  );
};
