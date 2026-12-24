import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Images } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { GalleryLightbox } from './GalleryLightbox';
import { SacredDivider } from './SacredMotifs';

export const GallerySection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const isMarathi = i18n.language !== 'en';
  const gallery = bundle.gallery;
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const featuredPhotos = useMemo(() => {
    if (!gallery || gallery.length === 0) return [];
    const starred = gallery.filter((item) => item.is_featured);
    if (starred.length >= 4) {
      return starred.slice(0, 6);
    }
    const usedIds = new Set(starred.map((s) => s.id));
    const supplement = gallery.filter((item) => !usedIds.has(item.id));
    return [...starred, ...supplement].slice(0, 6);
  }, [gallery]);

  // Policy: Hide homepage photography section cleanly until organizers publish authentic photos
  if (featuredPhotos.length === 0) {
    return null;
  }

  return (
    <section id="gallery" className="relative bg-[#FAF0D7] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9E3E00]">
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

        {/* Asymmetric Editorial Photo Showcase (4-6 Admin-Curated Highlights) */}
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-12">
          {featuredPhotos.map((item, idx) => {
            const caption = isMarathi
              ? item.caption_mr || item.caption_en
              : item.caption_en || item.caption_mr;
            const spanClass =
              idx === 0
                ? 'sm:col-span-2 lg:col-span-7 lg:row-span-2'
                : idx === 1 || idx === 2
                  ? 'lg:col-span-5'
                  : 'lg:col-span-4';

            const imgFrameClass =
              idx === 0
                ? 'aspect-[16/10] lg:h-[390px] lg:aspect-auto'
                : idx === 1 || idx === 2
                  ? 'aspect-[16/10] lg:h-[180px] lg:aspect-auto'
                  : 'aspect-[4/3]';

            return (
              <figure
                key={item.id}
                className={`group overflow-hidden border border-[#D4AF37]/55 bg-[#FFF5DF] p-2.5 ${spanClass}`}
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="block w-full cursor-pointer overflow-hidden focus-visible:outline-2 focus-visible:outline-[#F58220]"
                  aria-label={caption || t('gallery.title')}
                >
                  <img
                    src={item.thumbnail_url || item.image_url}
                    alt={caption || t('gallery.title')}
                    loading="lazy"
                    className={`w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${imgFrameClass}`}
                  />
                </button>
                {(caption || item.edition_year_label) && (
                  <figcaption className="mt-2.5 flex items-center justify-between gap-2 px-1">
                    <span className="truncate devanagari-safe text-xs font-medium text-[#450609]">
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

        <div className="mt-10 text-center">
          <Link
            to="/gallery"
            className="inline-flex min-h-[46px] items-center gap-2 border border-[#D4AF37] bg-[#450609] px-7 py-2.5 text-sm font-semibold text-[#FFF5DF] transition-colors hover:bg-[#650E1B]"
          >
            <Images className="h-4 w-4 text-[#F58220]" aria-hidden="true" />
            <span>{t('gallery.viewFullGallery')}</span>
            <ArrowRight className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <GalleryLightbox
        items={featuredPhotos}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        titleFallback={t('gallery.title')}
      />
    </section>
  );
};
