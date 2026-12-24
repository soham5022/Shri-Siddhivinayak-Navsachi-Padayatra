import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { GalleryItemRecord } from '../types/database';

interface GalleryLightboxProps {
  items: GalleryItemRecord[];
  activeIndex: number | null;
  onChangeIndex: (next: number | null) => void;
  titleFallback: string;
}

export const GalleryLightbox: React.FC<GalleryLightboxProps> = ({
  items,
  activeIndex,
  onChangeIndex,
  titleFallback,
}) => {
  const { t, i18n } = useTranslation();
  const isMarathi = i18n.language !== 'en';
  const touchStartXRef = useRef<number | null>(null);

  const handleNext = () => {
    if (activeIndex === null || items.length === 0) return;
    onChangeIndex((activeIndex + 1) % items.length);
  };

  const handlePrev = () => {
    if (activeIndex === null || items.length === 0) return;
    onChangeIndex((activeIndex - 1 + items.length) % items.length);
  };

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChangeIndex(null);
      if (e.key === 'ArrowRight' && items.length > 1) {
        onChangeIndex((activeIndex + 1) % items.length);
      }
      if (e.key === 'ArrowLeft' && items.length > 1) {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, items.length, onChangeIndex]);

  if (activeIndex === null || !items[activeIndex]) {
    return null;
  }

  const activePhoto = items[activeIndex];
  const caption =
    (isMarathi ? activePhoto.caption_mr : activePhoto.caption_en)?.trim() ||
    activePhoto.caption_en ||
    activePhoto.caption_mr;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#160B07]/95 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={caption || titleFallback}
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
        <span className="text-xs font-medium text-[#D4AF37]">
          {activeIndex + 1} / {items.length}
          {activePhoto.edition_year_label ? ` • ${activePhoto.edition_year_label}` : ''}
        </span>
        <button
          type="button"
          onClick={() => onChangeIndex(null)}
          aria-label={t('gallery.closeLightbox')}
          className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border border-[#D4AF37]/45 bg-[#450609] text-[#FFF5DF] hover:border-[#F58220]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="relative flex flex-1 items-center justify-center py-4">
        {items.length > 1 && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label={t('gallery.prevPhoto')}
            className="absolute left-1 z-10 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border border-[#D4AF37]/50 bg-[#450609]/85 text-[#FFF5DF] hover:border-[#F58220]"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}

        <img
          src={activePhoto.image_url}
          alt={caption || titleFallback}
          className="max-h-[78vh] max-w-full border border-[#D4AF37]/40 object-contain"
        />

        {items.length > 1 && (
          <button
            type="button"
            onClick={handleNext}
            aria-label={t('gallery.nextPhoto')}
            className="absolute right-1 z-10 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border border-[#D4AF37]/50 bg-[#450609]/85 text-[#FFF5DF] hover:border-[#F58220]"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {caption && (
        <p className="pb-2 text-center devanagari-safe text-sm text-[#FFF5DF]/90">{caption}</p>
      )}
    </div>
  );
};
