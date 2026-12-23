import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { TempleDivider } from './SacredMotifs';
import type { GalleryPhoto, SupportedLanguage } from '../types/padayatra';

interface GallerySectionProps {
  items: GalleryPhoto[];
}

/**
 * Reusable Gallery Section
 * Automatically hides itself when no authentic previous padayatra photographs are provided.
 */
export const GallerySection: React.FC<GallerySectionProps> = ({ items }) => {
  const { t, i18n } = useTranslation();
  const shouldReduceMotion = useReducedMotion();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';

  if (!items || items.length === 0) {
    return null;
  }

  return (
    <section
      id="gallery"
      className="bg-[#F6EBDA] py-16 sm:py-24 border-b border-[#C9A24D]/35"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#E87524] mb-2">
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
          {items.map((photo, index) => (
            <motion.figure
              key={photo.id}
              initial={shouldReduceMotion ? undefined : { opacity: 0, y: 16 }}
              whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, delay: index * 0.05 }}
              className="border border-[#C9A24D]/55 bg-[#FFF8ED] p-2.5"
            >
              <div className="overflow-hidden aspect-[4/3] bg-[#302018]">
                <img
                  src={photo.imageUrl}
                  alt={photo.alt[lang]}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                />
              </div>
              {photo.caption && (
                <figcaption className="pt-2.5 pb-1 px-1 text-xs sm:text-sm text-[#5C463B]">
                  {photo.caption[lang]}
                </figcaption>
              )}
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
};
