import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { CalendarCheck2, ChevronDown, QrCode, Sparkles } from 'lucide-react';
import { ToranBorder } from './SacredMotifs';
import { usePublicEvent } from '../context/EventContext';
import type { SupportedLanguage } from '../types/padayatra';

interface HeroSectionProps {
  onOpenRegistrationNotice: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onOpenRegistrationNotice }) => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';

  const { event, settings } = bundle;
  const eventYear = lang === 'mr' ? event.edition_label_mr : event.edition_label_en;
  const title = (lang === 'mr' ? event.title_mr : event.title_en) || t('hero.title');
  const subtitle = (lang === 'mr' ? event.tagline_mr : event.tagline_en) || t('hero.subtitle');
  const orgLine =
    lang === 'mr'
      ? `${settings.organizer_name_mr || t('common.organizationName')} आयोजित`
      : `Organized by ${settings.organizer_name_en || t('common.organizationName')}`;

  const regStatus = event.registration_status;

  const primaryCtaLabel =
    regStatus === 'open'
      ? t('hero.openCta')
      : regStatus === 'closed'
      ? t('hero.closedCta')
      : t('hero.primaryCta');

  const handlePrimaryAction = () => {
    if (regStatus === 'open') {
      navigate('/register');
    } else {
      onOpenRegistrationNotice();
    }
  };

  const formattedConfirmedDate =
    event.date_confirmed && event.event_date
      ? new Intl.DateTimeFormat(lang === 'mr' ? 'mr-IN' : 'en-IN', {
          dateStyle: 'long',
        }).format(new Date(event.event_date))
      : null;

  const fadeUp = (delay: number) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <section
      id="home"
      className="relative bg-[#2A090F] text-[#FFF8ED] overflow-hidden border-b border-[#C9A24D]/45"
    >
      <div className="relative z-20">
        <ToranBorder />
      </div>

      {/* Desktop Full-Bleed Sanctum Backdrop */}
      <div className="hidden lg:block absolute inset-0 z-0">
        <img
          src="/images/hero-siddhivinayak.jpg"
          alt={t('hero.imageAlt')}
          decoding="async"
          className="h-full w-full object-cover object-[76%_center]"
          fetchPriority="high"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, rgba(42, 9, 15, 0.94) 0%, rgba(48, 32, 24, 0.82) 44%, rgba(48, 32, 24, 0.28) 72%, rgba(42, 9, 15, 0.16) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-28"
          style={{
            background: 'linear-gradient(to top, rgba(42, 9, 15, 0.85), transparent)',
          }}
        />
      </div>

      {/* Mobile & Portrait Tablet Dedicated Sanctum Frame */}
      <div className="lg:hidden relative w-full aspect-[4/3] sm:aspect-[16/10] overflow-hidden border-b border-[#C9A24D]/30">
        <img
          src="/images/hero-siddhivinayak.jpg"
          alt={t('hero.imageAlt')}
          decoding="async"
          className="h-full w-full object-cover object-[86%_22%]"
          fetchPriority="high"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to top, #2A090F 0%, rgba(42, 9, 15, 0.35) 36%, transparent 100%)',
          }}
        />
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 mx-auto flex max-w-7xl flex-col justify-between px-5 pb-10 pt-6 sm:px-8 lg:min-h-[calc(92svh-4.75rem)] lg:pt-20 lg:pb-8 lg:px-10">
        <div className="my-auto max-w-2xl">
          {/* Event Year & Optional Confirmed Date Badges */}
          <motion.div {...fadeUp(0.05)} className="mb-5 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 border border-[#C9A24D]/65 bg-[#3B1018]/90 px-3.5 py-1.5 text-xs sm:text-sm font-medium tracking-wide text-[#FFF8ED]">
              <Sparkles className="h-3.5 w-3.5 text-[#E87524]" aria-hidden="true" />
              <span>{t('hero.badge', { year: eventYear })}</span>
            </span>

            {formattedConfirmedDate && (
              <span className="inline-flex items-center gap-2 border border-[#E87524]/70 bg-[#650E1B]/95 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[#FFF8ED]">
                <CalendarCheck2 className="h-3.5 w-3.5 text-[#E87524]" aria-hidden="true" />
                <span>{formattedConfirmedDate}</span>
              </span>
            )}
          </motion.div>

          {/* Organizer Attribution */}
          <motion.p
            {...fadeUp(0.12)}
            className="mb-3 text-sm sm:text-base font-medium tracking-wide text-[#C9A24D]"
          >
            {orgLine}
          </motion.p>

          {/* Sacred Main Title */}
          <motion.h1
            {...fadeUp(0.18)}
            className="font-display devanagari-safe text-3xl sm:text-5xl lg:text-[3.4rem] font-semibold text-[#FFF8ED] mb-5"
          >
            {title}
          </motion.h1>

          {/* Decorative Saffron-Gold Rule */}
          <motion.div
            {...fadeUp(0.24)}
            className="mb-5 flex items-center gap-3"
            aria-hidden="true"
          >
            <span className="h-[2px] w-14 bg-[#E87524]" />
            <span className="h-1.5 w-1.5 rotate-45 bg-[#C9A24D]" />
            <span className="h-px w-24 bg-[#C9A24D]/45" />
          </motion.div>

          {/* Devotional Tagline */}
          <motion.p
            {...fadeUp(0.28)}
            className="max-w-xl text-base sm:text-lg lg:text-xl text-[#FFF8ED]/92 leading-relaxed mb-8"
          >
            {subtitle}
          </motion.p>

          {/* Action Buttons */}
          <motion.div
            {...fadeUp(0.35)}
            className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-4"
          >
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="inline-flex min-h-[48px] items-center justify-center gap-2.5 bg-[#E87524] px-7 py-3.5 text-sm sm:text-base font-semibold text-[#302018] hover:bg-[#f08437] transition-colors shadow-lg cursor-pointer"
            >
              <span>{primaryCtaLabel}</span>
            </button>

            <a
              href="#about"
              className="inline-flex min-h-[48px] items-center justify-center border border-[#C9A24D]/75 bg-[#302018]/65 px-7 py-3.5 text-sm sm:text-base font-medium text-[#FFF8ED] hover:bg-[#650E1B]/80 transition-colors"
            >
              {t('hero.secondaryCta')}
            </a>

            {regStatus !== 'coming_soon' && (
              <Link
                to="/pass"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 border border-[#C9A24D]/45 bg-[#2A090F]/75 px-5 py-3.5 text-sm font-medium text-[#C9A24D] hover:bg-[#650E1B]/75 transition-colors"
              >
                <QrCode className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
                <span>{t('hero.passCta')}</span>
              </Link>
            )}
          </motion.div>
        </div>

        {/* Subtle Animated Scroll Indicator */}
        <div className="mt-10 lg:mt-12 flex justify-center">
          <a
            href="#about"
            aria-label={t('hero.scrollIndicator')}
            className="group inline-flex flex-col items-center gap-1.5 text-xs tracking-wider text-[#FFF8ED]/75 hover:text-[#C9A24D] transition-colors"
          >
            <span>{t('hero.scrollIndicator')}</span>
            <motion.span
              animate={shouldReduceMotion ? undefined : { y: [0, 5, 0] }}
              transition={
                shouldReduceMotion
                  ? undefined
                  : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
              }
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#C9A24D]/45 group-hover:border-[#C9A24D]"
            >
              <ChevronDown className="h-4 w-4 text-[#C9A24D]" />
            </motion.span>
          </a>
        </div>
      </div>
    </section>
  );
};
