import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FolderOpen, Images, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Footer } from '../components/Footer';
import { GalleryLightbox } from '../components/GalleryLightbox';
import { Navbar } from '../components/Navbar';
import { RegistrationModal } from '../components/RegistrationModal';
import { SacredDivider, TempleCornerOrnament } from '../components/SacredMotifs';
import { SeoHead } from '../components/SeoHead';
import { usePublicEvent } from '../context/EventContext';

export const GalleryPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const isMarathi = i18n.language !== 'en';
  const [modalOpen, setModalOpen] = useState(false);

  const [selectedAlbumId, setSelectedAlbumId] = useState<string>('ALL');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const publishedPhotos = bundle.gallery ?? [];
  const rawAlbums = bundle.galleryAlbums ?? [];

  // Only show albums that are published AND contain at least 1 published photo
  const visibleAlbums = useMemo(() => {
    return rawAlbums
      .map((album) => {
        const photos = publishedPhotos.filter((p) => p.album_id === album.id);
        if (!album.is_published || photos.length === 0) return null;
        const explicitCover = photos.find((p) => p.id === album.cover_photo_id);
        const cover = explicitCover ?? photos[0];
        return { album, photos, cover };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [rawAlbums, publishedPhotos]);

  const featuredPhotos = useMemo(
    () => publishedPhotos.filter((p) => p.is_featured),
    [publishedPhotos]
  );

  const filteredPhotos = useMemo(() => {
    if (selectedAlbumId === 'ALL') return publishedPhotos;
    if (selectedAlbumId === 'FEATURED') return featuredPhotos;
    return publishedPhotos.filter((p) => p.album_id === selectedAlbumId);
  }, [featuredPhotos, publishedPhotos, selectedAlbumId]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF5DF] text-[#160B07]">
      <SeoHead
        title={`${t('gallery.pageTitle')} — ${isMarathi ? bundle.event.title_mr : bundle.event.title_en}`}
        description={t('gallery.pageSubtitle')}
        canonicalPath="/gallery"
      />
      <Navbar onOpenRegistrationNotice={() => setModalOpen(true)} />

      <main className="temple-paper-surface flex-1 pt-24 pb-16 sm:pt-28 sm:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#650E1B] hover:text-[#9E3E00]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('common.backToHome')}</span>
            </Link>
          </div>

          <header className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9E3E00]">
              {t('gallery.eyebrow')}
            </p>
            <h1 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-5xl">
              {t('gallery.pageTitle')}
            </h1>
            <SacredDivider className="mx-auto my-5 w-40 text-[#D4AF37]" />
            <p className="mx-auto max-w-2xl devanagari-safe text-sm text-[#160B07]/85 sm:text-base">
              {t('gallery.pageSubtitle')}
            </p>
          </header>

          {publishedPhotos.length === 0 ? (
            <div className="relative mx-auto mt-12 max-w-2xl border border-dashed border-[#D4AF37]/75 bg-[#FAF0D7]/70 p-10 text-center">
              <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-8 w-8 text-[#D4AF37]" />
              <TempleCornerOrnament className="pointer-events-none absolute bottom-2 right-2 h-8 w-8 rotate-180 text-[#D4AF37]" />
              <Images className="mx-auto h-10 w-10 text-[#650E1B]/75" aria-hidden="true" />
              <h2 className="mt-4 font-display devanagari-safe text-2xl font-bold text-[#450609]">
                {t('gallery.emptyTitle')}
              </h2>
              <p className="mt-2 devanagari-safe text-sm leading-relaxed text-[#160B07]/80">
                {t('gallery.emptyBody')}
              </p>
            </div>
          ) : (
            <>
              {/* Year-Wise Published Albums Strip */}
              {visibleAlbums.length > 0 && (
                <section aria-labelledby="albums-heading" className="mt-12">
                  <h2
                    id="albums-heading"
                    className="mb-5 font-display devanagari-safe text-2xl font-bold text-[#450609]"
                  >
                    {t('gallery.albumsTitle')}
                  </h2>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {visibleAlbums.map(({ album, photos, cover }) => {
                      const title = isMarathi ? album.title_mr : album.title_en;
                      const isSelected = selectedAlbumId === album.id;
                      return (
                        <button
                          key={album.id}
                          type="button"
                          onClick={() => {
                            setSelectedAlbumId(isSelected ? 'ALL' : album.id);
                            setLightboxIndex(null);
                          }}
                          className={`group overflow-hidden border text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-2 border-[#450609] bg-[#450609] text-[#FFF5DF]'
                              : 'border-[#D4AF37]/60 bg-[#FAF0D7] text-[#160B07] hover:border-[#F58220]'
                          }`}
                        >
                          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#160B07]/10">
                            <img
                              src={cover.thumbnail_url || cover.image_url}
                              alt={title}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                            {album.year_label && (
                              <span className="absolute top-2.5 right-2.5 border border-[#D4AF37]/70 bg-[#450609]/90 px-2.5 py-0.5 text-[11px] font-bold text-[#D4AF37]">
                                {album.year_label}
                              </span>
                            )}
                          </div>
                          <div className="p-4">
                            <p className="font-display devanagari-safe text-lg font-bold leading-snug">
                              {title}
                            </p>
                            <p
                              className={`mt-1 flex items-center gap-1.5 text-xs ${
                                isSelected ? 'text-[#D4AF37]' : 'text-[#650E1B]'
                              }`}
                            >
                              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t('gallery.photosCount', { count: photos.length })}</span>
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Filter Bar */}
              <div className="mt-10 flex flex-wrap items-center justify-center gap-2 border-y border-[#D4AF37]/30 py-4">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAlbumId('ALL');
                    setLightboxIndex(null);
                  }}
                  className={`min-h-[40px] cursor-pointer border px-4 py-1.5 text-xs font-semibold transition-colors ${
                    selectedAlbumId === 'ALL'
                      ? 'border-[#450609] bg-[#450609] text-[#FFF5DF]'
                      : 'border-[#D4AF37]/60 bg-[#FAF0D7] text-[#450609] hover:border-[#F58220]'
                  }`}
                >
                  {t('gallery.allAlbums')} ({publishedPhotos.length})
                </button>

                {featuredPhotos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAlbumId('FEATURED');
                      setLightboxIndex(null);
                    }}
                    className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border px-4 py-1.5 text-xs font-semibold transition-colors ${
                      selectedAlbumId === 'FEATURED'
                        ? 'border-[#450609] bg-[#450609] text-[#FFF5DF]'
                        : 'border-[#D4AF37]/60 bg-[#FAF0D7] text-[#450609] hover:border-[#F58220]'
                    }`}
                  >
                    <Star className="h-3.5 w-3.5 text-[#F58220]" aria-hidden="true" />
                    <span>
                      {t('gallery.featuredTitle')} ({featuredPhotos.length})
                    </span>
                  </button>
                )}

                {visibleAlbums.map(({ album, photos }) => (
                  <button
                    key={album.id}
                    type="button"
                    onClick={() => {
                      setSelectedAlbumId(album.id);
                      setLightboxIndex(null);
                    }}
                    className={`min-h-[40px] cursor-pointer border px-4 py-1.5 text-xs font-semibold transition-colors ${
                      selectedAlbumId === album.id
                        ? 'border-[#450609] bg-[#450609] text-[#FFF5DF]'
                        : 'border-[#D4AF37]/60 bg-[#FAF0D7] text-[#450609] hover:border-[#F58220]'
                    }`}
                  >
                    {isMarathi ? album.title_mr : album.title_en} ({photos.length})
                  </button>
                ))}
              </div>

              {/* Preserves Natural Photo Aspect Ratios cleanly via Responsive Masonry Columns */}
              <div className="mt-10 columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
                {filteredPhotos.map((item, idx) => {
                  const caption = isMarathi
                    ? item.caption_mr || item.caption_en
                    : item.caption_en || item.caption_mr;
                  return (
                    <figure
                      key={item.id}
                      className="break-inside-avoid overflow-hidden border border-[#D4AF37]/50 bg-[#FAF0D7] p-2.5"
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
                          className="w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                        />
                      </button>
                      {(caption || item.edition_year_label) && (
                        <figcaption className="mt-2.5 flex items-center justify-between gap-2 px-1">
                          <span className="devanagari-safe text-xs font-medium text-[#450609]">
                            {caption}
                          </span>
                          {item.edition_year_label && (
                            <span className="shrink-0 border border-[#D4AF37]/40 bg-[#FFF5DF] px-2 py-0.5 text-[10px] font-bold text-[#9E3E00]">
                              {item.edition_year_label}
                            </span>
                          )}
                        </figcaption>
                      )}
                    </figure>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
      <RegistrationModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
      <GalleryLightbox
        items={filteredPhotos}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        titleFallback={t('gallery.pageTitle')}
      />
    </div>
  );
};
