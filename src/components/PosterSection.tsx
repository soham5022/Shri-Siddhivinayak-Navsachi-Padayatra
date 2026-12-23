import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Download,
  Maximize2,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
  MessageCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { isSectionVisible, resolveEventAssets } from '../config/assets';
import { SACRED_VIEWPORT, sanctumReveal } from '../lib/motion';
import { SacredDivider, TempleCornerOrnament, TwentyOneEditionCrest } from './SacredMotifs';

export const PosterSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const shouldReduceMotion = useReducedMotion();
  const lang = i18n.language === 'en' ? 'en' : 'mr';
  const assets = resolveEventAssets(bundle.settings);
  const posterUrl = assets.officialPoster;

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setZoom(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  if (!isSectionVisible(bundle.settings, 'poster')) {
    return null;
  }

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const text = `${t('poster.shareText')} ${shareUrl}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: t('common.eventTitle'),
          text: t('poster.shareText'),
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or Web Share unsupported; fall through cleanly
      }
    }
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setCopiedShare(true);
        window.setTimeout(() => setCopiedShare(false), 2200);
      }
    } catch {
      // Clipboard blocked
    }
  };

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(
    `${t('poster.shareText')} ${typeof window !== 'undefined' ? window.location.origin : ''}`
  )}`;

  return (
    <section
      id="poster"
      className="relative border-y border-[#D4AF37]/30 bg-[#450609] py-16 text-[#FFF5DF] sm:py-24"
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <div className="text-center">
          <p className="chapter-kicker text-[#F58220]">{t('chapters.ch5')}</p>
          <p className="mt-2 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
            {t('poster.eyebrow')}
          </p>
          <h2 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#FFF5DF] sm:text-4xl">
            {t('poster.title')}
          </h2>
          <SacredDivider variant="dark" className="mx-auto my-5 w-40 text-[#D4AF37]" />
          <p className="mx-auto max-w-2xl devanagari-safe text-sm text-[#FFF5DF]/80 sm:text-base">
            {t('poster.subtitle')}
          </p>
        </div>

        <motion.div
          variants={shouldReduceMotion ? undefined : sanctumReveal}
          initial={shouldReduceMotion ? undefined : 'hidden'}
          whileInView={shouldReduceMotion ? undefined : 'visible'}
          viewport={SACRED_VIEWPORT}
        >
          {!posterUrl ? (
            <div className="relative mx-auto mt-10 max-w-2xl border border-[#D4AF37]/45 bg-[#650E1B]/45 p-8 text-center sm:p-12">
              <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-8 w-8 text-[#D4AF37]/70" />
              <TempleCornerOrnament className="pointer-events-none absolute top-2 right-2 h-8 w-8 rotate-90 text-[#D4AF37]/70" />
              <TwentyOneEditionCrest
                className="mx-auto h-24 w-24"
                lang={lang}
                label={lang === 'mr' ? '२१' : '21'}
              />
              <h3 className="mt-5 font-display devanagari-safe text-xl font-semibold text-[#FFF5DF] sm:text-2xl">
                {t('poster.pendingTitle')}
              </h3>
              <p className="mt-2.5 devanagari-safe text-sm leading-relaxed text-[#FFF5DF]/80">
                {t('poster.pendingBody')}
              </p>
            </div>
          ) : (
            <div className="mx-auto mt-10 max-w-3xl border border-[#D4AF37]/50 bg-[#160B07]/50 p-4 sm:p-6">
              <div className="group relative overflow-hidden border border-[#D4AF37]/30 bg-[#160B07]">
                <img
                  src={posterUrl}
                  alt={t('poster.title')}
                  loading="lazy"
                  className="mx-auto max-h-[560px] w-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setLightboxOpen(true);
                  }}
                  className="absolute right-3 bottom-3 inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-[#D4AF37]/60 bg-[#450609]/90 px-3.5 py-2 text-xs font-semibold text-[#FFF5DF] transition-colors hover:bg-[#650E1B]"
                >
                  <Maximize2 className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                  <span>{t('poster.fullscreen')}</span>
                </button>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={posterUrl}
                  download="Padayatra-Official-Invitation-Poster.jpg"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 bg-[#F58220] px-5 py-2.5 text-sm font-bold text-[#160B07] transition-colors hover:bg-[#ff9438]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{t('poster.download')}</span>
                </a>

                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-[#D4AF37]/60 bg-[#650E1B] px-5 py-2.5 text-sm font-semibold text-[#FFF5DF] transition-colors hover:border-[#F58220]"
                >
                  <Share2 className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                  <span>{copiedShare ? t('pass.shareCopied') : t('poster.share')}</span>
                </button>

                <a
                  href={whatsappShareHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 border border-[#D4AF37]/45 bg-[#160B07]/60 px-5 py-2.5 text-sm font-semibold text-[#FFF5DF] transition-colors hover:border-[#D4AF37]"
                >
                  <MessageCircle className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                  <span>{t('poster.shareWhatsapp')}</span>
                </a>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {lightboxOpen && posterUrl && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[#160B07]/95 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('poster.title')}
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#D4AF37]/30 pb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                aria-label={t('poster.zoomOut')}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D4AF37]/45 bg-[#450609] text-[#FFF5DF] hover:border-[#F58220]"
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                aria-label={t('poster.zoomIn')}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D4AF37]/45 bg-[#450609] text-[#FFF5DF] hover:border-[#F58220]"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="ml-2 text-xs text-[#D4AF37]">{Math.round(zoom * 100)}%</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setLightboxOpen(false);
                setZoom(1);
              }}
              aria-label={t('common.closeModal')}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D4AF37]/45 bg-[#450609] text-[#FFF5DF] hover:border-[#F58220]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex-1 overflow-auto p-4 text-center">
            <img
              src={posterUrl}
              alt={t('poster.title')}
              style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
              className="mx-auto max-h-full transition-transform duration-150"
            />
          </div>
        </div>
      )}
    </section>
  );
};
