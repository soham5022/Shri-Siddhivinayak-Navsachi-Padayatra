import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { MapPin, Info, Compass } from 'lucide-react';
import { PadukaMotif, ToranBorder } from './SacredMotifs';
import { eventConfig } from '../config/eventConfig';
import type { SupportedLanguage } from '../types/padayatra';

export const RouteSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const shouldReduceMotion = useReducedMotion();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';

  const {
    startPoint,
    destinationPoint,
    referenceYearNote,
    isReferenceOnly,
    upcomingRouteConfirmed,
    intermediateStops,
  } = eventConfig.route;

  return (
    <section
      id="route"
      className="relative bg-[#650E1B] text-[#FFF8ED] py-16 sm:py-24 border-b border-[#C9A24D]/45 overflow-hidden"
    >
      {/* Top Traditional Scalloped Toran Border */}
      <div className="absolute inset-x-0 top-0 opacity-75">
        <ToranBorder />
      </div>

      {/* Subtle Warm Ambient Sanctum Vignette */}
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 25%, rgba(232, 117, 36, 0.22) 0%, transparent 58%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        {/* Section Header */}
        <motion.div
          initial={shouldReduceMotion ? undefined : { opacity: 0, y: 16 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-12 sm:mb-16"
        >
          <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#C9A24D] mb-2">
            {t('route.eyebrow')}
          </p>
          <h2 className="font-display devanagari-safe text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#FFF8ED] mb-4">
            {t('route.title')}
          </h2>

          {/* Reference Route Badge */}
          {isReferenceOnly && (
            <div className="inline-flex items-center gap-2 border border-[#C9A24D]/60 bg-[#440710]/85 px-4 py-1.5 text-xs sm:text-sm font-medium text-[#C9A24D] mb-4">
              <Compass className="h-3.5 w-3.5 text-[#E87524]" aria-hidden="true" />
              <span>{referenceYearNote[lang]}</span>
            </div>
          )}

          <p className="text-sm sm:text-base text-[#FFF8ED]/85 leading-relaxed">
            {t('route.subtitle')}
          </p>
        </motion.div>

        {/* Illustrated Route Visualization */}
        <motion.div
          initial={shouldReduceMotion ? undefined : { opacity: 0, y: 18 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7, delay: 0.08 }}
          className="relative border border-[#C9A24D]/50 bg-[#4A0913]/90 p-6 sm:p-10 lg:p-12 mb-10"
        >
          {/* Decorative Inner Corner Marks */}
          <div className="pointer-events-none absolute inset-2.5 border border-[#C9A24D]/20" aria-hidden="true" />

          <div className="relative grid grid-cols-1 md:grid-cols-11 gap-8 md:gap-4 items-center">
            {/* Starting Point: Airoli Sector 5 */}
            <div className="md:col-span-4 flex flex-col items-center md:items-start text-center md:text-left">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A24D] bg-[#650E1B] text-[#E87524] shadow-sm">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-xs font-semibold tracking-wider uppercase text-[#C9A24D] mb-1.5">
                {t('route.startLabel')}
              </span>
              <h3 className="font-display devanagari-safe text-xl sm:text-2xl font-semibold text-[#FFF8ED] mb-1.5">
                {startPoint.title[lang]}
              </h3>
              <p className="text-xs sm:text-sm text-[#FFF8ED]/75">
                {startPoint.locality[lang]}
              </p>
            </div>

            {/* Traditional Illustrated Path Connector (Horizontal on md+, Vertical on mobile) */}
            <div className="md:col-span-3 flex flex-col items-center justify-center py-2">
              {/* Mobile Vertical Motif Connector */}
              <div className="flex md:hidden flex-col items-center gap-2 text-[#C9A24D]" aria-hidden="true">
                <span className="h-8 w-px border-l border-dashed border-[#C9A24D]/75" />
                <div className="flex items-center justify-center h-11 w-11 rounded-full border border-[#C9A24D]/65 bg-[#650E1B] text-[#E87524]">
                  <PadukaMotif className="h-6 w-6" />
                </div>
                <span className="text-xs font-medium tracking-wide text-[#C9A24D]">
                  {t('route.journeySymbolText')}
                </span>
                <span className="h-8 w-px border-l border-dashed border-[#C9A24D]/75" />
              </div>

              {/* Desktop Horizontal Arched Illustrated Path */}
              <div className="hidden md:flex flex-col items-center w-full" aria-hidden="true">
                <svg
                  viewBox="0 0 220 72"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-full max-w-[230px] h-auto"
                >
                  {/* Base subtle guide arc */}
                  <path
                    d="M12 46 Q110 8 208 46"
                    stroke="#C9A24D"
                    strokeOpacity="0.35"
                    strokeWidth="1.2"
                  />
                  {/* Dotted sacred pilgrimage line */}
                  <path
                    d="M12 46 Q110 8 208 46"
                    stroke="#E87524"
                    strokeWidth="2"
                    strokeDasharray="4 6"
                    strokeLinecap="round"
                  />
                  {/* Endpoints */}
                  <circle cx="12" cy="46" r="4" fill="#E87524" stroke="#FFF8ED" strokeWidth="1.2" />
                  <circle cx="208" cy="46" r="4" fill="#C9A24D" stroke="#FFF8ED" strokeWidth="1.2" />
                  {/* Center Medallion Circle */}
                  <circle cx="110" cy="27" r="16" fill="#650E1B" stroke="#C9A24D" strokeWidth="1.2" />
                </svg>
                <div className="-mt-[57px] mb-5 flex items-center justify-center text-[#E87524]">
                  <PadukaMotif className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium tracking-wider text-[#C9A24D]">
                  {t('route.journeySymbolText')}
                </span>
              </div>
            </div>

            {/* Destination: Prabhadevi, Dadar */}
            <div className="md:col-span-4 flex flex-col items-center md:items-end text-center md:text-right">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A24D] bg-[#650E1B] text-[#C9A24D] shadow-sm">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-xs font-semibold tracking-wider uppercase text-[#C9A24D] mb-1.5">
                {t('route.destinationLabel')}
              </span>
              <h3 className="font-display devanagari-safe text-xl sm:text-2xl font-semibold text-[#FFF8ED] mb-1.5">
                {destinationPoint.title[lang]}
              </h3>
              <p className="text-xs sm:text-sm text-[#FFF8ED]/75">
                {destinationPoint.locality[lang]}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Future Confirmed Intermediate Stops (hidden until officially announced) */}
        {upcomingRouteConfirmed && intermediateStops.length > 0 && (
          <div className="mx-auto max-w-4xl border border-[#C9A24D]/45 bg-[#4A0913]/75 px-6 py-5 mb-8">
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {intermediateStops.map((stop, idx) => (
                <li key={stop.id} className="flex items-start gap-2.5 text-sm">
                  <span className="font-display text-base font-semibold text-[#E87524]">
                    {idx + 1}.
                  </span>
                  <div>
                    <p className="font-medium text-[#FFF8ED]">{stop.name[lang]}</p>
                    {stop.landmark && (
                      <p className="text-xs text-[#FFF8ED]/70">{stop.landmark[lang]}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Official Upcoming Route Notice */}
        {!upcomingRouteConfirmed && (
          <motion.div
            initial={shouldReduceMotion ? undefined : { opacity: 0, y: 12 }}
            whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, delay: 0.12 }}
            className="mx-auto max-w-3xl border border-[#C9A24D]/55 bg-[#36060E]/90 px-5 py-4 sm:px-7 sm:py-5 flex items-start gap-3.5"
          >
            <Info className="h-5 w-5 text-[#E87524] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h4 className="font-display devanagari-safe text-base sm:text-lg font-semibold text-[#FFF8ED] mb-1">
                {t('route.upcomingNoticeTitle')}
              </h4>
              <p className="text-xs sm:text-sm text-[#FFF8ED]/80 leading-relaxed">
                {t('route.upcomingNoticeDescription')}
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
};
