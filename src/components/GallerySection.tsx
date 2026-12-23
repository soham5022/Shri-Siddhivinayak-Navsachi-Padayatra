import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { TempleDivider } from './SacredMotifs';
import { usePublicEvent } from '../context/EventContext';
import type { GalleryItemRecord } from '../types/database';
import type { GalleryPhoto, SupportedLanguage } from '../types/padayatra';

interface GallerySectionProps {
  items?: GalleryPhoto[];
}

/**
 * Reusable Gallery Section
 * Automatically hides itself when no authentic event photographs are configured.
 */
export const GallerySection: React.FC<GallerySectionProps> = ({ items }) => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const shouldReduceMotion = useReducedMotion();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryItemRecord | null>(null);

  const dbGallery = bundle.gallery;
  const effectiveItems: GalleryItemRecord[] =
    dbGallery.length > 0
      ? dbGallery
      : (items ?? []).map((p) => ({
          id: p.id,
          event_id: bundle.event.id,
          storage_path: null,
          image_url: p.imageUrl,
          alt_mr: p.alt.mr,
          alt_en: p.alt.en,
          caption_mr: p.caption?.mr ?? null,
          caption_en: p.caption?.en ?? null,
          edition_year_label: p.year ?? null,
          is_published: true,
          display_order: 0,
          created_at: '',
          updated_at: '',
        }));

  if (effectiveItems.length === 0) {
    return null;
  }

  return (
    <section
      id="gallery"
      className="bg-[#F6EBDA] py-16 sm:py-24 border-b border-[#C9A24D]/35"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#B44B09] mb-2">
            {t('gallery.eyebrow')}
          </p>
          <h2 className="font-display devanagari-safe text-3xl sm:text-4xl font-semibold text-[#650E1B] mb-4">
            {t('gallery.title')}
          </h2>
          <TempleDivider className="mb-4" />
          <p className="text-sm sm:text-base text-[#5C463B]">
            {t('gallery.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {effectiveItems.map((photo, index) => (
            <motion.figure
              key={photo.id}
              initial={shouldReduceMotion ? undefined : { opacity: 0, y: 16 }}
              whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, delay: index * 0.05 }}
              className="border border-[#C9A24D]/55 bg-[#FFF8ED] p-2.5"
            >
              <button
                type="button"
                onClick={() => setSelectedPhoto(photo)}
                className="w-full overflow-hidden aspect-[4/3] bg-[#302018] block cursor-pointer"
              >
                <img
                  src={photo.image_url}
                  alt={lang === 'mr' ? photo.alt_mr : photo.alt_en}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                />
              </button>
              {(photo.caption_mr || photo.caption_en || photo.edition_year_label) && (
                <figcaption className="pt-2.5 pb-1 px-1 flex items-center justify-between gap-2 text-xs sm:text-sm text-[#5C463B]">
                  <span>{lang === 'mr' ? photo.caption_mr : photo.caption_en}</span>
                  {photo.edition_year_label && (
                    <span className="text-[11px] font-semibold text-[#650E1B] bg-[#F6EBDA] px-2 py-0.5 border border-[#C9A24D]/50">
                      {photo.edition_year_label}
                    </span>
                  )}
                </figcaption>
              )}
            </motion.figure>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F0B0E]/85 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-[#FFF8ED] border border-[#C9A24D] p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedPhoto(null)}
              aria-label={t('common.closeModal')}
              className="absolute right-4 top-4 z-10 h-10 w-10 inline-flex items-center justify-center bg-[#650E1B] text-[#FFF8ED] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={selectedPhoto.image_url}
              alt={lang === 'mr' ? selectedPhoto.alt_mr : selectedPhoto.alt_en}
              decoding="async"
              className="max-h-[78vh] w-full object-contain bg-[#302018]"
            />
            {(selectedPhoto.caption_mr || selectedPhoto.caption_en) && (
              <p className="pt-3 px-2 text-sm text-[#302018] text-center">
                {lang === 'mr' ? selectedPhoto.caption_mr : selectedPhoto.caption_en}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
