import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { SacredDivider } from './SacredMotifs';

export const GallerySection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const isMarathi = i18n.language !== 'en';
  const gallery = bundle.gallery;

  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const years = useMemo(() => {
    const unique = new Set<string>();
    gallery.forEach((item) => {
      const label = item.edition_year_label?.trim();
      if (label) unique.add(label);
    });
    return Array.from(unique).sort((a, b) => b.localeCompare(a));
  }, [gallery]);

  const filteredItems = useMemo(() => {
    if (selectedYear === 'ALL') return gallery;
    return gallery.filter((item) => item.edition_year_label?.trim() === selectedYear);
  }, [gallery, selectedYear]);

  const handleNext = useCallback(() => {
    setLightboxIndex((curr) =>
      curr === null || filteredItems.length === 0
        ? null
        : (curr + 1) % filteredItems.length
    );
  }, [filteredItems.length]);

  const handlePrev = useCallback(() => {
    setLightboxIndex((curr) =>
      curr === null || filteredItems.length === 0
        ? null
        : (curr - 1 + filteredItems.length) % filteredItems.length
    );
  }, [filteredItems.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, lightboxIndex]);

  // Policy: Hide empty photography showcase gracefully until authentic photos arrive.
  if (!gallery || gallery.length === 0) {
    return null;
  }

  const activePhoto =
    lightboxIndex !== null && filteredItems[lightboxIndex] ? filteredItems[lightboxIndex] : null;

  return (
    <section id="gallery" className="relative bg-[#FAF0D7] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="text-center">
          <p className="chapter-kicker text-[#9E3E00]">{t('chapters.ch5')}</p>
          <p className="mt-2 text-xs font-bold uppercase tracking-[0.2em] text-[#9E3E00]">
            {t('gallery.eyebrow')}
          </p>
          <h2 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl">
            {t('gallery.title')}
          </h2>
          <SacredDivider className="mx-auto my-5 w-40 text-[#D4AF37]" />
          <p className="mx-auto max-w-2xl devanagari-safe text-sm text-[#160B07]/85 sm:text-base">
            {t('gallery.subtitle')}
          </p>
        </div>

        {/* Year-wise Album Filter Pills */}
        {years.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedYear('ALL');
                setLightboxIndex(null);
              }}
              className={`min-h-[40px] cursor-pointer border px-4 py-1.5 text-xs font-semibold transition-colors ${
                selectedYear === 'ALL'
                  ? 'border-[#450609] bg-[#450609] text-[#FFF5DF]'
                  : 'border-[#D4AF37]/60 bg-[#FFF5DF] text-[#450609] hover:border-[#F58220]'
              }`}
            >
              {t('gallery.allYears')}
            </button>
            {years.map((year) => (
              <button
                key={year}
                type="button"
                onClick={() => {
                  setSelectedYear(year);
                  setLightboxIndex(null);
                }}
                className={`min-h-[40px] cursor-pointer border px-4 py-1.5 text-xs font-semibold transition-colors ${
                  selectedYear === year
                    ? 'border-[#450609] bg-[#450609] text-[#FFF5DF]'
                    : 'border-[#D4AF37]/60 bg-[#FFF5DF] text-[#450609] hover:border-[#F58220]'
                }`}
              >
                {year}
              </button>
            ))}
          </div>
        )}

        {/* Asymmetric Editorial Photo Rhythm (Lead wide hero feature + varied column crops) */}
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item, idx) => {
            const caption = isMarathi
              ? item.caption_mr || item.caption_en || item.alt_mr
              : item.caption_en || item.caption_mr || item.alt_en;
            const isLead = idx === 0 && filteredItems.length > 2;
            return (
              <figure
                key={item.id}
                className={`overflow-hidden border border-[#D4AF37]/50 bg-[#FFF5DF] p-2.5 ${
                  isLead ? 'sm:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="block w-full cursor-pointer overflow-hidden focus-visible:outline-2 focus-visible:outline-[#F58220]"
                  aria-label={caption || t('gallery.title')}
                >
                  <img
                    src={item.image_url}
                    alt={caption || t('gallery.title')}
                    loading="lazy"
                    className={`w-full object-cover transition-transform duration-500 hover:scale-[1.02] ${
                      isLead ? 'aspect-[16/10]' : idx % 2 === 1 ? 'aspect-[4/5]' : 'aspect-[4/3]'
                    }`}
                  />
                </button>
                {(caption || item.edition_year_label) && (
                  <figcaption className="mt-2.5 flex items-center justify-between gap-2 px-1">
                    <span className="devanagari-safe text-xs font-medium text-[#450609]">
                      {caption}
                    </span>
                    {item.edition_year_label && (
                      <span className="shrink-0 border border-[#D4AF37]/40 bg-[#FAF0D7] px-2 py-0.5 text-[10px] font-bold text-[#9E3E00]">
                        {item.edition_year_label}
                      </span>
                    )}
                  </figcaption>
                )}
              </figure>
            );
          })}
        </div>
      </div>

      {/* Fullscreen Touch-Swipe Lightbox */}
      {activePhoto && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#160B07]/95 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('gallery.title')}
          onTouchStart={(e) => {
            touchStartXRef.current = e.changedTouches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartXRef.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
            const delta = endX - touchStartXRef.current;
            if (Math.abs(delta) >= 40) {
              if (delta < 0) handleNext();
              else handlePrev();
            }
            touchStartXRef.current = null;
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#D4AF37]">
              {(lightboxIndex ?? 0) + 1} / {filteredItems.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label={t('gallery.closeLightbox')}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D4AF37]/45 bg-[#450609] text-[#FFF5DF] hover:border-[#F58220]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center py-4">
            {filteredItems.length > 1 && (
              <button
                type="button"
                onClick={handlePrev}
                aria-label={t('gallery.prevPhoto')}
                className="absolute left-1 z-10 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D4AF37]/50 bg-[#450609]/85 text-[#FFF5DF] hover:border-[#F58220]"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            )}

            <img
              src={activePhoto.image_url}
              alt={
                (isMarathi ? activePhoto.caption_mr : activePhoto.caption_en) || t('gallery.title')
              }
              className="max-h-[78vh] max-w-full border border-[#D4AF37]/40 object-contain"
            />

            {filteredItems.length > 1 && (
              <button
                type="button"
                onClick={handleNext}
                aria-label={t('gallery.nextPhoto')}
                className="absolute right-1 z-10 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D4AF37]/50 bg-[#450609]/85 text-[#FFF5DF] hover:border-[#F58220]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>

          <p className="pb-2 text-center devanagari-safe text-sm text-[#FFF5DF]/90">
            {isMarathi
              ? activePhoto.caption_mr || activePhoto.caption_en
              : activePhoto.caption_en || activePhoto.caption_mr}
          </p>
        </div>
      )}
    </section>
  );
};
