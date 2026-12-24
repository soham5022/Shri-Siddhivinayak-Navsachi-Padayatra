import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  MapPin,
  Flag,
  Compass,
  Clock,
  Info,
  Route,
  Maximize2,
  Minimize2,
  ExternalLink,
  X,
  ZoomIn,
  ZoomOut,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { resolveEventAssets } from '../config/assets';
import { LotusMedallion, SacredDivider, TempleCornerOrnament } from './SacredMotifs';

export const RouteSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const isMarathi = i18n.language !== 'en';
  const { settings, routeStops } = bundle;
  const assets = resolveEventAssets(settings);

  const [mapExpanded, setMapExpanded] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<1 | 1.5 | 2>(1);

  useEffect(() => {
    if (!fullscreenOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreenOpen(false);
        setZoomLevel(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreenOpen]);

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

  const distanceValue =
    typeof settings.route_distance_km === 'number' && settings.route_distance_km > 0
      ? settings.route_distance_km
      : 28.1;

  const formattedDistance = isMarathi
    ? `${distanceValue} किमी`
    : `${distanceValue} km`;

  const durationText =
    (isMarathi ? settings.route_duration_mr : settings.route_duration_en)?.trim() ||
    t('route.durationDefault');

  const googleMapsUrl =
    settings.google_maps_url?.trim() ||
    'https://www.google.com/maps/dir/?api=1&origin=Shri+Siddhivinayak+Temple,+Sector+5,+Airoli,+Navi+Mumbai&destination=Shree+Siddhivinayak+Temple,+Prabhadevi,+Mumbai&travelmode=walking';

  const corridorRaw = t('route.corridorNodes', { returnObjects: true });
  const corridorNodes = Array.isArray(corridorRaw) ? (corridorRaw as string[]) : [];

  const routeOverview = isMarathi ? settings.route_note_mr : settings.route_note_en;

  return (
    <section
      id="route"
      className="relative overflow-hidden border-y border-[#D4AF37]/30 bg-[#450609] py-16 text-[#FFF5DF] sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Heading & Editorial Hero Lockup */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 border border-[#D4AF37]/50 bg-[#650E1B] px-3.5 py-1 text-xs font-semibold text-[#D4AF37]">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isConfirmed ? t('route.confirmedTag') : t('route.schematicBadge')}</span>
          </span>

          <h2 className="mt-4 font-display devanagari-safe text-3xl font-bold text-[#FFF5DF] sm:text-4xl">
            {t('route.heroHeading')}
          </h2>
          <p className="mt-2 font-display devanagari-safe text-lg font-semibold text-[#D4AF37] sm:text-xl">
            {t('route.heroDistanceHeadline')}
          </p>
          <p className="mt-1 devanagari-safe text-sm italic text-[#F58220] sm:text-base">
            {t('route.heroTagline')}
          </p>

          <SacredDivider className="mx-auto my-5 w-40 text-[#D4AF37]" />
          <p className="devanagari-safe text-sm leading-relaxed text-[#FFF5DF]/85 sm:text-base">
            {isConfirmed ? routeOverview || t('route.confirmedSubtitle') : t('route.subtitle')}
          </p>
        </div>

        {/* Distance & Google Maps Duration Reference Strip */}
        <div className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-2">
          <div className="border border-[#D4AF37]/45 bg-[#160B07]/45 p-4 text-center sm:text-left">
            <p className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D4AF37] sm:justify-start">
              <Route className="h-4 w-4 text-[#F58220]" aria-hidden="true" />
              <span>{t('route.distanceLabel')}</span>
            </p>
            <p className="mt-1.5 font-display devanagari-safe text-2xl font-bold text-[#FFF5DF]">
              {formattedDistance}
            </p>
          </div>
          <div className="border border-[#D4AF37]/45 bg-[#160B07]/45 p-4 text-center sm:text-left">
            <p className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D4AF37] sm:justify-start">
              <Clock className="h-4 w-4 text-[#F58220]" aria-hidden="true" />
              <span>{t('route.durationLabel')}</span>
            </p>
            <p className="mt-1.5 font-display devanagari-safe text-2xl font-bold text-[#FFF5DF]">
              {durationText}
            </p>
          </div>
        </div>

        {/* Schematic Start -> Destination Sacred Arc */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.55 }}
          className="relative mt-10 grid items-center gap-6 lg:grid-cols-11"
        >
          {/* Starting Temple Card */}
          <div className="relative border border-[#D4AF37]/50 bg-[#650E1B]/55 p-6 lg:col-span-4">
            <TempleCornerOrnament className="pointer-events-none absolute top-1.5 left-1.5 h-7 w-7 text-[#D4AF37]/75" />
            <div className="mb-4 overflow-hidden border border-[#D4AF37]/30 bg-[#160B07]/45">
              {assets.startingTemple ? (
                <img
                  src={assets.startingTemple}
                  alt={startName}
                  loading="lazy"
                  className="aspect-video w-full object-cover"
                />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center p-4 text-center">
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

          {/* Animated Golden Connecting Path */}
          <div className="flex flex-col items-center justify-center px-2 py-2 lg:col-span-3">
            <svg
              viewBox="0 0 220 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="hidden w-full lg:block"
              aria-hidden="true"
            >
              <path
                d="M12 42 C70 10, 150 10, 208 42"
                stroke="#D4AF37"
                strokeWidth="2.2"
                strokeDasharray="6 6"
                className="padayatra-gold-dash"
              />
              <circle cx="12" cy="42" r="5" fill="#F58220" stroke="#D4AF37" strokeWidth="1.5" />
              <circle cx="208" cy="42" r="5" fill="#D4AF37" stroke="#FFF5DF" strokeWidth="1.5" />
            </svg>
            <div className="my-2 h-10 w-0.5 border-l-2 border-dashed border-[#D4AF37] lg:hidden" />
            <span className="border border-[#D4AF37]/40 bg-[#160B07]/60 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
              {formattedDistance} • {t('route.journeySymbolText')}
            </span>
          </div>

          {/* Destination Temple Card */}
          <div className="relative border border-[#D4AF37]/50 bg-[#650E1B]/55 p-6 lg:col-span-4">
            <TempleCornerOrnament className="pointer-events-none absolute top-1.5 right-1.5 h-7 w-7 rotate-90 text-[#D4AF37]/75" />
            <div className="mb-4 overflow-hidden border border-[#D4AF37]/30 bg-[#160B07]/45">
              {assets.destinationTemple ? (
                <img
                  src={assets.destinationTemple}
                  alt={destName}
                  loading="lazy"
                  className="aspect-video w-full object-cover"
                />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center p-4 text-center">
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

        {/* Approximate Geographic Corridor Strip + Reference Google Maps Viewer */}
        <div className="mt-10 border border-[#D4AF37]/40 bg-[#160B07]/50 p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display devanagari-safe text-lg font-bold text-[#D4AF37]">
                {t('route.corridorTitle')}
              </h3>
              <p className="mt-1 devanagari-safe text-xs leading-relaxed text-[#FFF5DF]/80">
                {t('route.corridorNote')}
              </p>
            </div>
          </div>

          {corridorNodes.length > 0 && (
            <ol
              aria-label={t('route.corridorTitle')}
              className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
            >
              {corridorNodes.map((nodeLabel, idx) => (
                <li
                  key={nodeLabel}
                  className="flex items-center gap-2.5 border border-[#D4AF37]/30 bg-[#450609]/85 px-3.5 py-2.5"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center border border-[#D4AF37]/60 bg-[#650E1B] text-[11px] font-bold text-[#D4AF37]">
                    {idx + 1}
                  </span>
                  <span className="devanagari-safe text-xs font-medium text-[#FFF5DF] sm:text-sm">
                    {nodeLabel}
                  </span>
                </li>
              ))}
            </ol>
          )}

          <p className="mt-4 devanagari-safe text-xs leading-relaxed text-[#D4AF37]/90">
            {t('route.estimateDisclaimer')}
          </p>

          {/* Action Buttons: Expand Map, Fullscreen Preview, Google Maps Link */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {assets.routeMapReference && (
              <>
                <button
                  type="button"
                  onClick={() => setMapExpanded((prev) => !prev)}
                  aria-expanded={mapExpanded}
                  className="inline-flex min-h-[44px] items-center gap-2 border border-[#D4AF37]/70 bg-[#650E1B] px-4 py-2 text-xs font-semibold text-[#FFF5DF] transition-colors hover:bg-[#450609] sm:text-sm cursor-pointer"
                >
                  {mapExpanded ? (
                    <ChevronUp className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                  )}
                  <span>{mapExpanded ? t('route.collapseMap') : t('route.expandMap')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setZoomLevel(1);
                    setFullscreenOpen(true);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 border border-[#D4AF37]/60 bg-[#160B07]/70 px-4 py-2 text-xs font-semibold text-[#D4AF37] transition-colors hover:bg-[#650E1B] sm:text-sm cursor-pointer"
                >
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t('route.fullscreenMap')}</span>
                </button>
              </>
            )}

            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 bg-[#F58220] px-4 py-2 text-xs font-bold text-[#160B07] transition-colors hover:bg-[#ff9438] sm:text-sm"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>{t('route.openGoogleMaps')}</span>
            </a>
          </div>

          {/* Expandable Map Preview */}
          {assets.routeMapReference && mapExpanded && (
            <div className="mt-5 border border-[#D4AF37]/60 bg-[#160B07] p-2 sm:p-3">
              <div className="relative overflow-hidden border border-[#D4AF37]/30">
                <img
                  src={assets.routeMapReference}
                  alt={t('route.mapImageAlt')}
                  loading="lazy"
                  className="mx-auto max-h-[540px] w-full object-contain bg-[#FAF0D7]"
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#D4AF37]">
                <span>{formattedDistance} • {durationText}</span>
                <button
                  type="button"
                  onClick={() => setFullscreenOpen(true)}
                  className="inline-flex items-center gap-1 font-semibold underline hover:text-[#FFF5DF] cursor-pointer"
                >
                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                  <span>{t('route.fullscreenMap')}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Official Route Stops (Rendered only when confirmed by organizers) */}
        {isConfirmed && routeStops.length > 0 ? (
          <div className="mt-10 border border-[#D4AF37]/35 bg-[#160B07]/40 p-6 sm:p-8">
            <h3 className="font-display devanagari-safe text-xl font-bold text-[#D4AF37]">
              {t('route.stopsHeading')}
            </h3>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {routeStops.map((stop, idx) => (
                <div
                  key={stop.id}
                  className="border border-[#D4AF37]/25 bg-[#450609]/80 p-4"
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
          <div className="mx-auto mt-8 flex max-w-3xl items-start gap-3 border border-[#D4AF37]/35 bg-[#160B07]/45 px-5 py-4 text-left">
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

      {/* Fullscreen Route Map Lightbox */}
      {fullscreenOpen && assets.routeMapReference && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('route.fullscreenMap')}
          className="fixed inset-0 z-50 flex flex-col bg-[#160B07]/95 p-3 sm:p-6"
        >
          <div className="mx-auto mb-3 flex w-full max-w-6xl items-center justify-between gap-3 border-b border-[#D4AF37]/35 pb-3">
            <div>
              <p className="font-display devanagari-safe text-sm font-bold text-[#FFF5DF] sm:text-base">
                {t('route.heroHeading')} — {formattedDistance}
              </p>
              <p className="devanagari-safe text-[11px] text-[#D4AF37]">
                {t('route.durationLabel')}: {durationText}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => (z === 2 ? 1.5 : 1))}
                aria-label={t('poster.zoomOut')}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center border border-[#D4AF37]/60 bg-[#450609] px-2.5 text-xs text-[#FFF5DF] hover:bg-[#650E1B] cursor-pointer"
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => (z === 1 ? 1.5 : 2))}
                aria-label={t('poster.zoomIn')}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center border border-[#D4AF37]/60 bg-[#450609] px-2.5 text-xs text-[#FFF5DF] hover:bg-[#650E1B] cursor-pointer"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 bg-[#F58220] px-3 text-xs font-bold text-[#160B07]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('route.openGoogleMaps')}</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setFullscreenOpen(false);
                  setZoomLevel(1);
                }}
                aria-label={t('route.closeModal')}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center border border-[#D4AF37] bg-[#650E1B] text-[#FFF5DF] hover:bg-[#450609] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto flex items-center justify-center">
            <img
              src={assets.routeMapReference}
              alt={t('route.mapImageAlt')}
              style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }}
              className="max-h-[82vh] max-w-full border border-[#D4AF37]/50 bg-[#FAF0D7] object-contain transition-transform duration-200"
            />
          </div>

          <div className="mx-auto mt-3 flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 text-xs text-[#FFF5DF]/80">
            <span className="devanagari-safe">{t('route.estimateDisclaimer')}</span>
            <button
              type="button"
              onClick={() => setFullscreenOpen(false)}
              className="inline-flex items-center gap-1 text-[#D4AF37] underline cursor-pointer"
            >
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('route.closeModal')}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
