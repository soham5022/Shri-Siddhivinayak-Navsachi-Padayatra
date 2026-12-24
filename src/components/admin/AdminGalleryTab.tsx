import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FolderPlus,
  Image as ImageIcon,
  Images,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  DEFAULT_MAX_UPLOAD_MB,
  optimizeGalleryImage,
  validateGalleryUploadFile,
} from '../../lib/imageOptimizer';
import {
  deleteGalleryAlbum,
  deleteGalleryPhotoFull,
  resolveAdminGalleryPreviewUrls,
  saveEditionRow,
  saveGalleryAlbum,
  setGalleryPhotoPublishedState,
  uploadGalleryPhotoAsset,
} from '../../services/adminService';
import type { GalleryAlbumRecord, GalleryItemRecord } from '../../types/database';

interface AdminGalleryTabProps {
  eventId: string;
  editionYear: number;
  albums: GalleryAlbumRecord[];
  gallery: GalleryItemRecord[];
  onRefresh: () => Promise<void>;
}

export const AdminGalleryTab: React.FC<AdminGalleryTabProps> = ({
  eventId,
  editionYear,
  albums,
  gallery,
  onRefresh,
}) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'mr';

  // Album creation & editing state
  const [albumForm, setAlbumForm] = useState({
    id: '',
    title_mr: '',
    title_en: '',
    year_label: String(editionYear || 2027),
  });
  const [albumBusy, setAlbumBusy] = useState(false);

  // Batch Upload state
  const [targetAlbumId, setTargetAlbumId] = useState<string>('');
  const [maxSizeMb, setMaxSizeMb] = useState<number>(DEFAULT_MAX_UPLOAD_MB);
  const [publishOnUpload, setPublishOnUpload] = useState(false);
  const [featureOnUpload, setFeatureOnUpload] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);

  // Photo filter, selection, captions, & previews
  const [filterAlbumId, setFilterAlbumId] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [captionDrafts, setCaptionDrafts] = useState<
    Record<string, { mr: string; en: string; year: string }>
  >({});
  const [privatePreviewUrls, setPrivatePreviewUrls] = useState<Record<string, string>>({});
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteItems, setConfirmDeleteItems] = useState<GalleryItemRecord[] | null>(null);

  useEffect(() => {
    let active = true;
    void resolveAdminGalleryPreviewUrls(gallery)
      .then((urls) => {
        if (active) setPrivatePreviewUrls(urls);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [gallery]);

  const filteredPhotos = useMemo(() => {
    if (filterAlbumId === 'ALL') return gallery;
    if (filterAlbumId === 'NONE') return gallery.filter((g) => !g.album_id);
    return gallery.filter((g) => g.album_id === filterAlbumId);
  }, [filterAlbumId, gallery]);

  const handleSaveAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!albumForm.title_mr.trim() || !albumForm.title_en.trim()) return;
    setAlbumBusy(true);
    setFeedback(null);
    try {
      const yrNum = Number(albumForm.year_label.replace(/\D/g, ''));
      await saveGalleryAlbum(eventId, {
        ...(albumForm.id ? { id: albumForm.id } : {}),
        title_mr: albumForm.title_mr.trim(),
        title_en: albumForm.title_en.trim(),
        year_label: albumForm.year_label.trim() || null,
        event_year: Number.isFinite(yrNum) && yrNum >= 1990 && yrNum <= 2100 ? yrNum : null,
        display_order: albumForm.id ? undefined : albums.length + 1,
        is_published: albumForm.id
          ? albums.find((a) => a.id === albumForm.id)?.is_published ?? true
          : true,
      });
      setAlbumForm({ id: '', title_mr: '', title_en: '', year_label: String(editionYear || 2027) });
      await onRefresh();
      setFeedback({ type: 'ok', text: t('admin.saveSuccess') });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : t('admin.saveError') });
    } finally {
      setAlbumBusy(false);
    }
  };

  const handleFilesSelected = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const rejected: string[] = [];
      const validFiles: File[] = [];

      for (const file of files) {
        const check = validateGalleryUploadFile(file, maxSizeMb);
        if (!check.valid) {
          rejected.push(
            `${file.name} (${
              check.errorCode === 'FILE_TOO_LARGE'
                ? t('admin.gallery.fileRejectedSize')
                : t('admin.gallery.fileRejectedType')
            })`
          );
        } else {
          validFiles.push(file);
        }
      }

      if (validFiles.length === 0) {
        setFeedback({ type: 'err', text: rejected.join(' • ') });
        return;
      }

      setUploadProgress({ done: 0, total: validFiles.length });
      setFeedback(null);

      const chosenAlbum = albums.find((a) => a.id === targetAlbumId) ?? null;
      const uploadYear = chosenAlbum?.event_year ?? editionYear ?? 2027;
      const yearLabel = chosenAlbum?.year_label ?? String(uploadYear);

      let uploadedCount = 0;
      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        try {
          const optimized = await optimizeGalleryImage(file);
          await uploadGalleryPhotoAsset({
            eventId,
            eventYear: uploadYear,
            albumId: chosenAlbum?.id ?? null,
            displayFile: optimized.displayFile,
            thumbnailFile: optimized.thumbnailFile,
            isPublished: publishOnUpload,
            isFeatured: publishOnUpload && featureOnUpload,
            aspectRatio: optimized.aspectRatio,
            editionYearLabel: yearLabel,
            displayOrder: gallery.length + i + 1,
          });
          uploadedCount++;
        } catch (err) {
          rejected.push(
            `${file.name}: ${err instanceof Error ? err.message : t('admin.saveError')}`
          );
        }
        setUploadProgress({ done: i + 1, total: validFiles.length });
      }

      setUploadProgress(null);
      await onRefresh();

      if (rejected.length > 0) {
        setFeedback({
          type: 'err',
          text: `${t('admin.gallery.uploadComplete', { count: uploadedCount })} ${t('admin.gallery.uploadPartialErr')} ${rejected.join(' | ')}`,
        });
      } else {
        setFeedback({
          type: 'ok',
          text: t('admin.gallery.uploadComplete', { count: uploadedCount }),
        });
      }
    },
    [
      albums,
      editionYear,
      eventId,
      featureOnUpload,
      gallery.length,
      maxSizeMb,
      onRefresh,
      publishOnUpload,
      t,
      targetAlbumId,
    ]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkPublishState = async (publish: boolean) => {
    const targets = gallery.filter((g) => selectedIds.has(g.id));
    if (targets.length === 0) return;
    setBusyAction(publish ? 'bulk-pub' : 'bulk-unpub');
    setFeedback(null);
    try {
      for (const item of targets) {
        if (item.is_published !== publish) {
          await setGalleryPhotoPublishedState(eventId, item, publish);
        }
      }
      setSelectedIds(new Set());
      await onRefresh();
      setFeedback({ type: 'ok', text: t('admin.saveSuccess') });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : t('admin.saveError') });
    } finally {
      setBusyAction(null);
    }
  };

  const executeConfirmedDelete = async () => {
    if (!confirmDeleteItems || confirmDeleteItems.length === 0) return;
    setBusyAction('delete-photos');
    try {
      for (const item of confirmDeleteItems) {
        await deleteGalleryPhotoFull(eventId, item);
      }
      setConfirmDeleteItems(null);
      setSelectedIds(new Set());
      await onRefresh();
      setFeedback({ type: 'ok', text: t('admin.saveSuccess') });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : t('admin.saveError') });
    } finally {
      setBusyAction(null);
    }
  };

  const handleReorderPhoto = async (item: GalleryItemRecord, direction: -1 | 1) => {
    const idx = filteredPhotos.findIndex((p) => p.id === item.id);
    const swap = filteredPhotos[idx + direction];
    if (!swap) return;
    setBusyAction(`order-${item.id}`);
    try {
      await Promise.all([
        saveEditionRow<GalleryItemRecord>('gallery', eventId, {
          id: item.id,
          display_order: swap.display_order,
        }),
        saveEditionRow<GalleryItemRecord>('gallery', eventId, {
          id: swap.id,
          display_order: item.display_order,
        }),
      ]);
      await onRefresh();
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#650E1B] flex items-center gap-2">
            <Images className="h-5 w-5 text-[#E87524]" aria-hidden="true" />
            <span>{t('admin.gallery.title')}</span>
          </h2>
          <p className="text-xs text-stone-600 mt-0.5">{t('admin.gallery.subtitle')}</p>
        </div>

        <Link
          to="/gallery"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 border border-[#C9A24D] bg-[#FFF8ED] px-3.5 py-2 text-xs font-bold text-[#650E1B] hover:bg-[#FAF0D7]"
        >
          <span>{t('admin.gallery.previewPublicBtn')}</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {feedback && (
        <div
          role="alert"
          className={`p-3.5 text-xs sm:text-sm flex items-start gap-2 border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 1. Year-Wise Albums Manager */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <h3 className="text-base font-bold text-[#650E1B] flex items-center gap-2">
          <FolderPlus className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          <span>{t('admin.gallery.albumsSectionTitle')}</span>
        </h3>

        <form onSubmit={(e) => void handleSaveAlbum(e)} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              {t('admin.gallery.albumTitleMr')}
            </label>
            <input
              type="text"
              required
              value={albumForm.title_mr}
              onChange={(e) => setAlbumForm((prev) => ({ ...prev, title_mr: e.target.value }))}
              placeholder="उदा. २०२६ भक्तिमय क्षण"
              className="w-full min-h-[38px] border border-stone-300 px-2.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              {t('admin.gallery.albumTitleEn')}
            </label>
            <input
              type="text"
              required
              value={albumForm.title_en}
              onChange={(e) => setAlbumForm((prev) => ({ ...prev, title_en: e.target.value }))}
              placeholder="e.g. 2026 Sacred Highlights"
              className="w-full min-h-[38px] border border-stone-300 px-2.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              {t('admin.gallery.albumYearLabel')}
            </label>
            <input
              type="text"
              value={albumForm.year_label}
              onChange={(e) => setAlbumForm((prev) => ({ ...prev, year_label: e.target.value }))}
              placeholder="2026"
              className="w-full min-h-[38px] border border-stone-300 px-2.5 text-xs"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={albumBusy}
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#650E1B] px-3 py-2 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710] cursor-pointer"
            >
              <span>
                {albumForm.id ? t('admin.gallery.saveAlbum') : t('admin.gallery.createAlbumBtn')}
              </span>
            </button>
            {albumForm.id && (
              <button
                type="button"
                onClick={() =>
                  setAlbumForm({ id: '', title_mr: '', title_en: '', year_label: String(editionYear || 2027) })
                }
                className="border border-stone-300 px-3 py-2 text-xs cursor-pointer"
              >
                {t('admin.common.cancel')}
              </button>
            )}
          </div>
        </form>

        {albums.length === 0 ? (
          <p className="text-xs text-stone-500">{t('admin.gallery.noAlbums')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {albums.map((alb) => {
              const count = gallery.filter((g) => g.album_id === alb.id).length;
              return (
                <div key={alb.id} className="border border-stone-200 bg-stone-50 p-3 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-[#650E1B] truncate">
                        {lang === 'mr' ? alb.title_mr : alb.title_en}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        {alb.year_label || alb.event_year || '—'} • {count} photo(s)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await saveGalleryAlbum(eventId, { id: alb.id, is_published: !alb.is_published });
                        await onRefresh();
                      }}
                      className={`px-2 py-0.5 border font-semibold cursor-pointer ${
                        alb.is_published
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-amber-50 border-amber-300 text-amber-800'
                      }`}
                    >
                      {alb.is_published ? t('admin.gallery.published') : t('admin.gallery.draftPrivate')}
                    </button>
                  </div>
                  <div className="flex items-center justify-end gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setAlbumForm({
                          id: alb.id,
                          title_mr: alb.title_mr,
                          title_en: alb.title_en,
                          year_label: alb.year_label ?? String(alb.event_year ?? ''),
                        })
                      }
                      className="text-stone-700 underline cursor-pointer"
                    >
                      {t('admin.gallery.editAlbum')}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(t('admin.gallery.confirmDeleteAlbum'))) return;
                        await deleteGalleryAlbum(eventId, alb.id);
                        await onRefresh();
                      }}
                      className="text-red-700 underline cursor-pointer"
                    >
                      {t('admin.gallery.deleteAlbum')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Drag & Drop Multi-File Uploader with Auto-Optimization */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <h3 className="text-base font-bold text-[#650E1B] flex items-center gap-2">
          <Upload className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          <span>{t('admin.gallery.uploadSectionTitle')}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              {t('admin.gallery.targetAlbum')}
            </label>
            <select
              value={targetAlbumId}
              onChange={(e) => setTargetAlbumId(e.target.value)}
              className="w-full min-h-[38px] border border-stone-300 px-2.5 text-xs bg-white"
            >
              <option value="">{t('admin.gallery.noAlbumOption')}</option>
              {albums.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.year_label ? `[${a.year_label}] ` : ''}
                  {lang === 'mr' ? a.title_mr : a.title_en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              {t('admin.gallery.maxUploadLimit')}
            </label>
            <select
              value={maxSizeMb}
              onChange={(e) => setMaxSizeMb(Number(e.target.value))}
              className="w-full min-h-[38px] border border-stone-300 px-2.5 text-xs bg-white"
            >
              <option value={5}>5 MB / file</option>
              <option value={10}>10 MB / file</option>
              <option value={15}>15 MB / file</option>
            </select>
          </div>

          <div className="flex flex-col justify-end gap-1.5 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={publishOnUpload}
                onChange={(e) => setPublishOnUpload(e.target.checked)}
                className="h-4 w-4 accent-[#650E1B]"
              />
              <span>{t('admin.gallery.publishOnUpload')}</span>
            </label>
            {publishOnUpload && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featureOnUpload}
                  onChange={(e) => setFeatureOnUpload(e.target.checked)}
                  className="h-4 w-4 accent-[#650E1B]"
                />
                <span>{t('admin.gallery.markFeaturedOnUpload')}</span>
              </label>
            )}
          </div>
        </div>

        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            if (e.dataTransfer.files?.length) {
              void handleFilesSelected(e.dataTransfer.files);
            }
          }}
          className={`flex flex-col items-center justify-center border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
            dragActive
              ? 'border-[#E87524] bg-[#FFF8ED]'
              : 'border-[#C9A24D] bg-stone-50 hover:bg-[#FFF8ED]/50'
          }`}
        >
          <ImageIcon className="h-8 w-8 text-[#650E1B]/70 mb-2" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-medium text-[#650E1B]">
            {t('admin.gallery.uploadDropPrompt')}
          </span>
          <span className="mt-1 text-[11px] text-stone-500">
            WebP optimization, thumbnail generation & EXIF location metadata removal happen automatically before upload.
          </span>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                void handleFilesSelected(e.target.files);
                e.target.value = '';
              }
            }}
          />
        </label>

        {uploadProgress && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#650E1B]">
              {t('admin.gallery.uploadingProgress', {
                done: uploadProgress.done,
                total: uploadProgress.total,
              })}
            </p>
            <div className="h-2.5 w-full bg-stone-200 overflow-hidden">
              <div
                className="h-full bg-[#E87524] transition-all duration-200"
                style={{
                  width: `${Math.round((uploadProgress.done / Math.max(1, uploadProgress.total)) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}
      </section>

      {/* 3. Curated Photographs & Bulk Controls */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-base font-bold text-[#650E1B]">
              {t('admin.gallery.photosSectionTitle')} ({filteredPhotos.length})
            </h3>
            <select
              aria-label="Filter gallery album"
              value={filterAlbumId}
              onChange={(e) => setFilterAlbumId(e.target.value)}
              className="border border-stone-300 px-2.5 py-1.5 text-xs bg-white"
            >
              <option value="ALL">{t('admin.gallery.filterAllAlbums')}</option>
              <option value="NONE">{t('admin.gallery.noAlbumOption')}</option>
              {albums.map((a) => (
                <option key={a.id} value={a.id}>
                  {lang === 'mr' ? a.title_mr : a.title_en}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                if (selectedIds.size === filteredPhotos.length && filteredPhotos.length > 0) {
                  setSelectedIds(new Set());
                } else {
                  setSelectedIds(new Set(filteredPhotos.map((p) => p.id)));
                }
              }}
              className="border border-stone-300 px-2.5 py-1.5 font-medium cursor-pointer"
            >
              {t('admin.gallery.selectAll')}
            </button>

            {selectedIds.size > 0 && (
              <>
                <span className="font-semibold text-[#650E1B]">
                  {t('admin.gallery.selectedCount', { count: selectedIds.size })}
                </span>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleBulkPublishState(true)}
                  className="bg-emerald-700 px-3 py-1.5 font-semibold text-white cursor-pointer"
                >
                  {t('admin.gallery.bulkPublish')}
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleBulkPublishState(false)}
                  className="bg-amber-700 px-3 py-1.5 font-semibold text-white cursor-pointer"
                >
                  {t('admin.gallery.bulkUnpublish')}
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    setConfirmDeleteItems(gallery.filter((g) => selectedIds.has(g.id)))
                  }
                  className="bg-red-700 px-3 py-1.5 font-semibold text-white cursor-pointer"
                >
                  {t('admin.gallery.bulkDelete')}
                </button>
              </>
            )}
          </div>
        </div>

        {filteredPhotos.length === 0 ? (
          <p className="text-xs text-stone-500">{t('admin.mediaCommittee.noGallery')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPhotos.map((item, idx) => {
              const previewSrc =
                item.storage_bucket === 'padayatra-gallery-private'
                  ? privatePreviewUrls[item.id] ?? ''
                  : item.thumbnail_url || item.image_url;
              const draft = captionDrafts[item.id] ?? {
                mr: item.caption_mr ?? '',
                en: item.caption_en ?? '',
                year: item.edition_year_label ?? '',
              };
              const album = albums.find((a) => a.id === item.album_id);
              const isCover = album?.cover_photo_id === item.id;

              return (
                <div
                  key={item.id}
                  className={`border p-3 space-y-2.5 text-xs ${
                    selectedIds.has(item.id)
                      ? 'border-[#650E1B] bg-[#FFF8ED]'
                      : 'border-stone-200 bg-white'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100 border border-stone-200">
                    {previewSrc ? (
                      <img
                        src={previewSrc}
                        alt={item.alt_en}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-stone-400">
                        <ImageIcon className="h-6 w-6" />
                      </div>
                    )}

                    <label className="absolute top-2 left-2 flex h-6 w-6 items-center justify-center bg-white/95 border border-stone-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(item.id)}
                        onChange={() => toggleSelect(item.id)}
                        aria-label={`Select photo ${item.id}`}
                        className="h-4 w-4 accent-[#650E1B]"
                      />
                    </label>

                    <div className="absolute top-2 right-2 flex gap-1">
                      {item.is_featured && (
                        <span className="bg-amber-600 text-white px-2 py-0.5 text-[10px] font-bold">
                          ★ Featured
                        </span>
                      )}
                      {isCover && (
                        <span className="bg-[#650E1B] text-[#FFF8ED] px-2 py-0.5 text-[10px] font-bold">
                          {t('admin.gallery.isCoverBadge')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Publish, Featured, Album Cover, Order Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={async () => {
                        setBusyAction(`pub-${item.id}`);
                        try {
                          await setGalleryPhotoPublishedState(eventId, item, !item.is_published);
                          await onRefresh();
                        } finally {
                          setBusyAction(null);
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 border font-semibold cursor-pointer ${
                        item.is_published
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-stone-100 border-stone-300 text-stone-700'
                      }`}
                    >
                      {item.is_published ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      <span>
                        {item.is_published
                          ? t('admin.gallery.published')
                          : t('admin.gallery.draftPrivate')}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!item.is_published}
                      onClick={async () => {
                        await saveEditionRow<GalleryItemRecord>('gallery', eventId, {
                          id: item.id,
                          is_featured: !item.is_featured,
                        });
                        await onRefresh();
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 border disabled:opacity-45 cursor-pointer ${
                        item.is_featured
                          ? 'bg-amber-50 border-amber-400 text-amber-900 font-semibold'
                          : 'border-stone-300 text-stone-600'
                      }`}
                    >
                      <Star className="h-3 w-3" />
                      <span>
                        {item.is_featured ? t('admin.gallery.featured') : t('admin.gallery.notFeatured')}
                      </span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => void handleReorderPhoto(item, -1)}
                        aria-label={t('admin.gallery.moveUp')}
                        className="border border-stone-300 p-1 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === filteredPhotos.length - 1}
                        onClick={() => void handleReorderPhoto(item, 1)}
                        aria-label={t('admin.gallery.moveDown')}
                        className="border border-stone-300 p-1 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteItems([item])}
                        aria-label="Delete photo"
                        className="border border-red-200 p-1 text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {/* Move Between Albums + Set Cover */}
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={t('admin.gallery.moveAlbumLabel')}
                      value={item.album_id ?? ''}
                      onChange={async (e) => {
                        await saveEditionRow<GalleryItemRecord>('gallery', eventId, {
                          id: item.id,
                          album_id: e.target.value || null,
                        });
                        await onRefresh();
                      }}
                      className="flex-1 min-h-[32px] border border-stone-300 px-2 bg-white text-[11px]"
                    >
                      <option value="">{t('admin.gallery.noAlbumOption')}</option>
                      {albums.map((a) => (
                        <option key={a.id} value={a.id}>
                          {lang === 'mr' ? a.title_mr : a.title_en}
                        </option>
                      ))}
                    </select>

                    {item.album_id && (
                      <button
                        type="button"
                        disabled={isCover}
                        onClick={async () => {
                          await saveGalleryAlbum(eventId, {
                            id: item.album_id!,
                            cover_photo_id: item.id,
                          });
                          await onRefresh();
                        }}
                        className="border border-[#C9A24D] px-2 py-1 text-[11px] font-semibold text-[#650E1B] disabled:opacity-45 cursor-pointer"
                      >
                        {t('admin.gallery.setCover')}
                      </button>
                    )}
                  </div>

                  {/* Inline Bilingual Caption Edit */}
                  <div className="space-y-1.5 border-t border-stone-100 pt-2">
                    <input
                      type="text"
                      placeholder={t('admin.mediaCommittee.captionMr')}
                      value={draft.mr}
                      onChange={(e) =>
                        setCaptionDrafts((prev) => ({
                          ...prev,
                          [item.id]: { ...draft, mr: e.target.value },
                        }))
                      }
                      className="w-full min-h-[30px] border border-stone-300 px-2 text-[11px]"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder={t('admin.mediaCommittee.captionEn')}
                        value={draft.en}
                        onChange={(e) =>
                          setCaptionDrafts((prev) => ({
                            ...prev,
                            [item.id]: { ...draft, en: e.target.value },
                          }))
                        }
                        className="flex-1 min-h-[30px] border border-stone-300 px-2 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await saveEditionRow<GalleryItemRecord>('gallery', eventId, {
                            id: item.id,
                            caption_mr: draft.mr.trim() || null,
                            caption_en: draft.en.trim() || null,
                            alt_mr: draft.mr.trim() || item.alt_mr,
                            alt_en: draft.en.trim() || item.alt_en,
                            edition_year_label: draft.year.trim() || null,
                          });
                          await onRefresh();
                          setFeedback({ type: 'ok', text: t('admin.saveSuccess') });
                        }}
                        className="bg-[#650E1B] px-2.5 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        {t('admin.gallery.saveCaption')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Delete Confirmation Modal */}
      {confirmDeleteItems && confirmDeleteItems.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="w-full max-w-md border-2 border-[#C9A24D] bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between">
              <h3 className="text-base font-bold text-[#650E1B] flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-700 shrink-0" />
                <span>
                  {t('admin.gallery.confirmDeletePhotoTitle')} ({confirmDeleteItems.length})
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setConfirmDeleteItems(null)}
                aria-label="Close"
                className="text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-stone-600">{t('admin.gallery.confirmDeletePhotoBody')}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteItems(null)}
                className="border border-stone-300 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
              >
                {t('admin.common.cancel')}
              </button>
              <button
                type="button"
                disabled={busyAction === 'delete-photos'}
                onClick={() => void executeConfirmedDelete()}
                className="bg-red-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-800 cursor-pointer"
              >
                {t('admin.gallery.confirmDeleteBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
