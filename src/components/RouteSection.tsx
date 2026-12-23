import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { MapPin, Flag, Compass, Clock, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { isSectionVisible, resolveEventAssets } from '../config/assets';
import { SACRED_VIEWPORT, sanctumReveal } from '../lib/motion';
import { LotusMedallion, PadukaMotif, SacredDivider, TempleCornerOrnament } from './SacredMotifs';

export const RouteSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const shouldReduceMotion = useReducedMotion();
  const isMarathi = i18n.language !== 'en';
  const { settings, routeStops } = bundle;

  if (!isSectionVisible(settings, 'route')) {
    return null;
  }

  const assets = resolveEventAssets(settings);
  const isConfirmed = settings.route_confirmed;
  const startStop = routeStops.find((s) => s.stop_role === 'start');
  const destStop = routeStops.find((s) => s.stop_role === 'destination');

  const startName = isMarathi
    ? startStop?.title_mr || t('route.startName')
    : startStop?.title_en || t('route.startName');
  const startRegion = isMarathi
    ? startStop?.locality_mr || t('route.startRegion')
    : startStop?.locality_en || t('route.startRegion');
  const destName = isMarathi
    ? destStop?.title_mr || t('route.destinationName')
    : destStop?.title_en || t('route.destinationName');
  const destRegion = isMarathi
    ? destStop?.locality_mr || t('route.destinationRegion')
    : destStop?.locality_en || t('route.destinationRegion');

  const routeOverview = isMarathi ? settings.route_note_mr : settings.route_note_en;

  return (
    <section
      id="route"
      className="relative overflow-hidden border-y border-[#D4AF37]/30 bg-[#450609] py-16 text-[#FFF5DF] sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-3xl text-center">
          <p className="chapter-kicker text-[#F58220]">{t('chapters.ch3')}</p>
          <span className="mt-3 inline-flex items-center gap-1.5 border border-[#D4AF37]/45 bg-[#650E1B] px-3.5 py-1 text-xs font-semibold text-[#D4AF37]">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isConfirmed ? t('route.confirmedTag') : t('route.schematicBadge')}</span>
          </span>

          <h2 className="mt-3 font-display devanagari-safe text-3xl font-bold text-[#FFF5DF] sm:text-4xl lg:text-[2.75rem]">
            {t('route.title')}
          </h2>
          <SacredDivider variant="dark" className="mx-auto my-5 w-40 text-[#D4AF37]" />
          <p className="devanagari-safe text-sm leading-relaxed text-[#FFF5DF]/85 sm:text-base">
            {isConfirmed ? routeOverview || t('route.confirmedSubtitle') : t('route.subtitle')}
          </p>
        </div>

        {/* Dual-Temple Sanctuary Span with Animated Paduka Path */}
        <motion.div
          variants={shouldReduceMotion ? undefined : sanctumReveal}
          initial={shouldReduceMotion ? undefined : 'hidden'}
          whileInView={shouldReduceMotion ? undefined : 'visible'}
          viewport={SACRED_VIEWPORT}
          className="relative mt-12 grid items-center gap-6 lg:grid-cols-11"
        >
          {/* Starting Temple Arch */}
          <div className="relative border border-[#D4AF37]/50 bg-[#650E1B]/50 p-6 lg:col-span-4">
            <TempleCornerOrnament className="pointer-events-none absolute top-1.5 left-1.5 h-7 w-7 text-[#D4AF37]/75" />
            <div className="mb-4 overflow-hidden border border-[#D4AF37]/30 bg-[#160B07]/45">
              {assets.startingTemple ? (
                <img
                  src={assets.startingTemple}
                  alt={startName}
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[16/10] w-full flex-col items-center justify-center p-4 text-center">
                  <LotusMedallion className="h-12 w-12" />
                  <span className="mt-2 text-[11px] uppercase tracking-wider text-[#D4AF37]/80">
                    {t('route.startLabel')}
                  </span>
                </div>
              )}
            </div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F58220]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('route.startLabel')}</span>
            </p>
            <h3 className="mt-1.5 font-display devanagari-safe text-lg font-bold text-[#FFF5DF]">
              {startName}
            </h3>
            <p className="mt-1 text-xs text-[#D4AF37]">{startRegion}</p>
          </div>

          {/* Animated Sacred Journey Vector */}
          <div className="flex flex-col items-center justify-center px-2 py-2 lg:col-span-3">
            <svg
              viewBox="0 0 220 68"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="hidden w-full lg:block"
              aria-hidden="true"
            >
              <path
                d="M14 44 C72 10, 148 10, 206 44"
                stroke="#D4AF37"
                strokeWidth="2.2"
                strokeDasharray="6 6"
                className="animate-sacred-path"
              />
              <circle cx="14" cy="44" r="5" fill="#F58220" stroke="#D4AF37" strokeWidth="1.5" />
              <circle cx="206" cy="44" r="5" fill="#D4AF37" stroke="#FFF5DF" strokeWidth="1.5" />
            </svg>
            <div className="my-2 h-10 w-0.5 border-l-2 border-dashed border-[#D4AF37] lg:hidden" />
            <div className="inline-flex items-center gap-2 border border-[#D4AF37]/45 bg-[#160B07]/65 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
              <PadukaMotif className="h-5 w-5 text-[#F58220]" />
              <span>{t('route.journeySymbolText')}</span>
            </div>
          </div>

          {/* Destination Temple Arch */}
          <div className="relative border border-[#D4AF37]/50 bg-[#650E1B]/50 p-6 lg:col-span-4">
            <TempleCornerOrnament className="pointer-events-none absolute top-1.5 right-1.5 h-7 w-7 rotate-90 text-[#D4AF37]/75" />
            <div className="mb-4 overflow-hidden border border-[#D4AF37]/30 bg-[#160B07]/45">
              {assets.destinationTemple ? (
                <img
                  src={assets.destinationTemple}
                  alt={destName}
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[16/10] w-full flex-col items-center justify-center p-4 text-center">
                  <LotusMedallion className="h-12 w-12" />
                  <span className="mt-2 text-[11px] uppercase tracking-wider text-[#D4AF37]/80">
                    {t('route.destinationLabel')}
                  </span>
                </div>
              )}
            </div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('route.destinationLabel')}</span>
            </p>
            <h3 className="mt-1.5 font-display devanagari-safe text-lg font-bold text-[#FFF5DF]">
              {destName}
            </h3>
            <p className="mt-1 text-xs text-[#D4AF37]">{destRegion}</p>
          </div>
        </motion.div>

        {/* Official Route Stops Rail (Only when organizer confirms route) */}
        {isConfirmed && routeStops.length > 0 ? (
          <div className="mt-12 border-t border-[#D4AF37]/35 pt-8">
            <h3 className="font-display devanagari-safe text-xl font-bold text-[#D4AF37]">
              {t('route.stopsHeading')}
            </h3>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {routeStops.map((stop, idx) => (
                <div
                  key={stop.id}
                  className="border-l-2 border-[#D4AF37] bg-[#160B07]/35 px-4 py-3"
                >
                  <p className="text-xs font-bold text-[#F58220]">
                    #{idx + 1}{' '}
                    {(isMarathi ? stop.estimated_time_mr : stop.estimated_time_en)?.trim() && (
                      <span className="ml-1 inline-flex items-center gap-1 text-[#D4AF37]">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {isMarathi ? stop.estimated_time_mr : stop.estimated_time_en}
                      </span>
                    )}
                  </p>
                  <p className="mt-1 font-display devanagari-safe text-base font-semibold text-[#FFF5DF]">
                    {isMarathi ? stop.title_mr : stop.title_en}
                  </p>
                  {(isMarathi ? stop.landmark_mr : stop.landmark_en)?.trim() && (
                    <p className="mt-1 devanagari-safe text-xs text-[#FFF5DF]/80">
                      {isMarathi ? stop.landmark_mr : stop.landmark_en}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto mt-10 flex max-w-2xl items-start gap-3 border border-[#D4AF37]/35 bg-[#160B07]/45 px-5 py-4 text-left">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#F58220]" aria-hidden="true" />
            <div>
              <p className="font-display devanagari-safe text-sm font-semibold text-[#FFF5DF]">
                {t('route.upcomingNoticeTitle')}
              </p>
              <p className="mt-1 devanagari-safe text-xs leading-relaxed text-[#FFF5DF]/80">
                {t('route.upcomingNoticeDescription')}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
