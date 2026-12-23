import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileImage,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  updateEventEdition,
  uploadEventMedia,
  upsertEventSettings,
} from '../../services/adminService';
import type { EventEdition, EventSettings } from '../../types/database';

interface AdminAppearanceTabProps {
  event: EventEdition;
  settings: EventSettings;
  onRefresh: () => Promise<void>;
  onOpenGallery: () => void;
}

type AssetSlotKey =
  | 'hero_image_url'
  | 'foundation_logo_url'
  | 'founder_photo_url'
  | 'about_image_url'
  | 'start_temple_image_url'
  | 'destination_temple_image_url'
  | 'pooja_image_url'
  | 'devotees_image_url'
  | 'social_share_image_url';

type VisibilityKey = keyof NonNullable<EventSettings['section_visibility']>;

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const FOCAL_OPTIONS = [
  { value: 'right', label: 'Right (Murti Sanctuary Focus — Recommended)' },
  { value: 'center', label: 'Center' },
  { value: 'top', label: 'Top (Crown / Mukut priority)' },
  { value: 'center 25%', label: 'Upper Third' },
  { value: 'center 35%', label: 'Slightly Above Center' },
  { value: 'bottom', label: 'Bottom' },
  { value: 'left', label: 'Left' },
];

export const AdminAppearanceTab: React.FC<AdminAppearanceTabProps> = ({
  event,
  settings,
  onRefresh,
  onOpenGallery,
}) => {
  const { t } = useTranslation();

  const [copyForm, setCopyForm] = useState({
    edition_number: event.edition_number ?? 21,
    title_mr: event.title_mr,
    title_en: event.title_en,
    tagline_mr: event.tagline_mr,
    tagline_en: event.tagline_en,
    promo_tagline_mr: event.promo_tagline_mr ?? '',
    promo_tagline_en: event.promo_tagline_en ?? '',
    hero_focal_point: settings.hero_focal_point || 'center',
    poster_published: Boolean(settings.poster_published),
  });

  const [visibility, setVisibility] = useState<Record<VisibilityKey, boolean>>({
    doorway: settings.section_visibility?.doorway !== false,
    emblem: settings.section_visibility?.emblem !== false,
    legacy: settings.section_visibility?.legacy !== false,
    about: settings.section_visibility?.about !== false,
    route: settings.section_visibility?.route !== false,
    programme: settings.section_visibility?.programme !== false,
    poster: settings.section_visibility?.poster !== false,
    organizers: settings.section_visibility?.organizers !== false,
    contact: settings.section_visibility?.contact !== false,
    guidelines: settings.section_visibility?.guidelines !== false,
    faqs: settings.section_visibility?.faqs !== false,
  });

  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setCopyForm({
      edition_number: event.edition_number ?? 21,
      title_mr: event.title_mr,
      title_en: event.title_en,
      tagline_mr: event.tagline_mr,
      tagline_en: event.tagline_en,
      promo_tagline_mr: event.promo_tagline_mr ?? '',
      promo_tagline_en: event.promo_tagline_en ?? '',
      hero_focal_point: settings.hero_focal_point || 'center',
      poster_published: Boolean(settings.poster_published),
    });
    setVisibility({
      doorway: settings.section_visibility?.doorway !== false,
      emblem: settings.section_visibility?.emblem !== false,
      legacy: settings.section_visibility?.legacy !== false,
      about: settings.section_visibility?.about !== false,
      route: settings.section_visibility?.route !== false,
      programme: settings.section_visibility?.programme !== false,
      poster: settings.section_visibility?.poster !== false,
      organizers: settings.section_visibility?.organizers !== false,
      contact: settings.section_visibility?.contact !== false,
      guidelines: settings.section_visibility?.guidelines !== false,
      faqs: settings.section_visibility?.faqs !== false,
    });
  }, [event, settings]);

  const validateFile = (file: File): string | null => {
    if (!ALLOWED_TYPES.has(file.type)) {
      return t('admin.mediaCommittee.uploadErrorType');
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return t('admin.mediaCommittee.uploadErrorSize');
    }
    return null;
  };

  const handleSaveAppearance = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('save');
    setFeedback(null);
    try {
      await updateEventEdition(event.id, {
        edition_number: Number(copyForm.edition_number) || 21,
        title_mr: copyForm.title_mr.trim(),
        title_en: copyForm.title_en.trim(),
        tagline_mr: copyForm.tagline_mr.trim(),
        tagline_en: copyForm.tagline_en.trim(),
        promo_tagline_mr: copyForm.promo_tagline_mr.trim(),
        promo_tagline_en: copyForm.promo_tagline_en.trim(),
      });

      await upsertEventSettings(event.id, {
        hero_focal_point: copyForm.hero_focal_point,
        poster_published: copyForm.poster_published,
        section_visibility: visibility,
      });

      await onRefresh();
      setFeedback({ type: 'ok', text: t('admin.saveSuccess') });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : t('admin.saveError'),
      });
    } finally {
      setBusy(null);
    }
  };

  const handleUploadAsset = async (
    slot: AssetSlotKey | 'poster_image_url',
    file: File
  ) => {
    const errMsg = validateFile(file);
    if (errMsg) {
      setFeedback({ type: 'err', text: errMsg });
      return;
    }
    setBusy(slot);
    setFeedback(null);
    try {
      const folder = slot === 'poster_image_url' ? 'posters' : 'assets';
      const uploaded = await uploadEventMedia(event.id, folder, file);
      const patch: Partial<EventSettings> =
        slot === 'poster_image_url'
          ? { poster_image_url: uploaded.publicUrl, poster_storage_path: uploaded.storagePath }
          : ({ [slot]: uploaded.publicUrl } as Partial<EventSettings>);

      await upsertEventSettings(event.id, patch);
      await onRefresh();
      setFeedback({ type: 'ok', text: t('admin.saveSuccess') });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : t('admin.saveError'),
      });
    } finally {
      setBusy(null);
    }
  };

  const handleClearAsset = async (slot: AssetSlotKey | 'poster_image_url') => {
    setBusy(slot);
    setFeedback(null);
    try {
      const patch: Partial<EventSettings> =
        slot === 'poster_image_url'
          ? { poster_image_url: null, poster_storage_path: null }
          : ({ [slot]: null } as Partial<EventSettings>);
      await upsertEventSettings(event.id, patch);
      await onRefresh();
      setFeedback({ type: 'ok', text: t('admin.saveSuccess') });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : t('admin.saveError'),
      });
    } finally {
      setBusy(null);
    }
  };

  const slots: Array<{ key: AssetSlotKey | 'poster_image_url'; label: string; value?: string | null }> = [
    { key: 'hero_image_url', label: t('admin.mediaCommittee.slotHero'), value: settings.hero_image_url },
    { key: 'foundation_logo_url', label: t('admin.mediaCommittee.slotLogo'), value: settings.foundation_logo_url },
    { key: 'founder_photo_url', label: t('admin.mediaCommittee.slotFounder'), value: settings.founder_photo_url },
    { key: 'poster_image_url', label: t('admin.mediaCommittee.posterTitle'), value: settings.poster_image_url },
    { key: 'about_image_url', label: t('admin.mediaCommittee.slotAbout'), value: settings.about_image_url },
    { key: 'start_temple_image_url', label: t('admin.mediaCommittee.slotStartTemple'), value: settings.start_temple_image_url },
    { key: 'destination_temple_image_url', label: t('admin.mediaCommittee.slotDestTemple'), value: settings.destination_temple_image_url },
    { key: 'pooja_image_url', label: t('admin.appearance.slotPooja'), value: settings.pooja_image_url },
    { key: 'devotees_image_url', label: t('admin.appearance.slotDevotees'), value: settings.devotees_image_url },
    { key: 'social_share_image_url', label: t('admin.mediaCommittee.slotShare'), value: settings.social_share_image_url },
  ];

  const visibilityControls: Array<{ key: VisibilityKey; label: string }> = [
    { key: 'doorway', label: t('admin.appearance.toggleDoorway') },
    { key: 'emblem', label: t('admin.appearance.toggleEmblem') },
    { key: 'legacy', label: t('admin.appearance.toggleLegacy') },
    { key: 'about', label: t('admin.appearance.toggleAbout') },
    { key: 'route', label: t('admin.appearance.toggleRoute') },
    { key: 'programme', label: t('admin.appearance.toggleProgramme') },
    { key: 'poster', label: t('admin.appearance.togglePoster') },
    { key: 'organizers', label: t('admin.appearance.toggleOrganizers') },
    { key: 'contact', label: t('admin.appearance.toggleContact') },
    { key: 'guidelines', label: t('admin.appearance.toggleGuidelines') },
    { key: 'faqs', label: t('admin.appearance.toggleFaqs') },
  ];

  return (
    <form onSubmit={(e) => void handleSaveAppearance(e)} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-stone-200 bg-white p-5">
        <div>
          <h2 className="text-lg font-bold text-[#650E1B]">{t('admin.appearance.title')}</h2>
          <p className="text-xs text-stone-500">{t('admin.appearance.subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenGallery}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('admin.appearance.openGalleryBtn')}</span>
          </button>
          <button
            type="submit"
            disabled={busy === 'save'}
            className="inline-flex cursor-pointer items-center gap-2 bg-[#650E1B] px-5 py-2.5 text-sm font-semibold text-[#FFF8ED] hover:bg-[#440710] disabled:opacity-60"
          >
            <Save className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
            <span>{busy === 'save' ? t('admin.settings.saving') : t('admin.settings.saveBtn')}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="alert"
          className={`flex items-center gap-2 border p-3.5 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-red-300 bg-red-50 text-red-900'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 1. Hero Headlines, Promo Tagline & Edition Emblem */}
      <section className="space-y-4 border border-stone-200 bg-white p-5">
        <h3 className="border-b pb-2 font-semibold text-[#650E1B]">
          {t('admin.appearance.heroCopySection')}
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              {t('admin.settings.editionNumber')}
            </label>
            <input
              type="number"
              min={1}
              value={copyForm.edition_number}
              onChange={(e) =>
                setCopyForm({ ...copyForm, edition_number: Number(e.target.value) || 21 })
              }
              className="min-h-[40px] w-full border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              {t('admin.appearance.focalLabel')}
            </label>
            <select
              value={copyForm.hero_focal_point}
              onChange={(e) =>
                setCopyForm({ ...copyForm, hero_focal_point: e.target.value })
              }
              className="min-h-[40px] w-full border border-stone-300 bg-white px-3 text-sm"
            >
              {FOCAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <label className="mt-6 flex cursor-pointer items-center gap-2 text-xs font-semibold text-stone-700">
            <input
              type="checkbox"
              checked={copyForm.poster_published}
              onChange={(e) =>
                setCopyForm({ ...copyForm, poster_published: e.target.checked })
              }
              className="h-4 w-4 accent-[#650E1B]"
            />
            <span>{t('admin.mediaCommittee.posterPublished')}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              {t('admin.settings.titleMr')}
            </label>
            <input
              type="text"
              value={copyForm.title_mr}
              onChange={(e) => setCopyForm({ ...copyForm, title_mr: e.target.value })}
              className="min-h-[40px] w-full border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              {t('admin.settings.titleEn')}
            </label>
            <input
              type="text"
              value={copyForm.title_en}
              onChange={(e) => setCopyForm({ ...copyForm, title_en: e.target.value })}
              className="min-h-[40px] w-full border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              {t('admin.settings.taglineMr')}
            </label>
            <input
              type="text"
              value={copyForm.tagline_mr}
              onChange={(e) => setCopyForm({ ...copyForm, tagline_mr: e.target.value })}
              className="min-h-[40px] w-full border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              {t('admin.settings.taglineEn')}
            </label>
            <input
              type="text"
              value={copyForm.tagline_en}
              onChange={(e) => setCopyForm({ ...copyForm, tagline_en: e.target.value })}
              className="min-h-[40px] w-full border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              {t('admin.settings.promoTaglineMr')}
            </label>
            <input
              type="text"
              value={copyForm.promo_tagline_mr}
              onChange={(e) =>
                setCopyForm({ ...copyForm, promo_tagline_mr: e.target.value })
              }
              className="min-h-[40px] w-full border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              {t('admin.settings.promoTaglineEn')}
            </label>
            <input
              type="text"
              value={copyForm.promo_tagline_en}
              onChange={(e) =>
                setCopyForm({ ...copyForm, promo_tagline_en: e.target.value })
              }
              className="min-h-[40px] w-full border border-stone-300 px-3 text-sm"
            />
          </div>
        </div>
      </section>

      {/* 2. Brand Photography Slots & Live Previews */}
      <section className="space-y-4 border border-stone-200 bg-white p-5">
        <h3 className="border-b pb-2 font-semibold text-[#650E1B]">
          {t('admin.appearance.assetsSection')}
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {slots.map((slot) => (
            <div
              key={slot.key}
              className="flex items-center justify-between gap-3 border border-stone-200 p-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                {slot.value ? (
                  <img
                    src={slot.value}
                    alt={slot.label}
                    style={
                      slot.key === 'hero_image_url'
                        ? { objectPosition: copyForm.hero_focal_point }
                        : undefined
                    }
                    className="h-14 w-14 shrink-0 border border-stone-300 object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-dashed border-stone-300 bg-stone-50 text-stone-400">
                    <FileImage className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-stone-800">{slot.label}</p>
                  <p className="truncate text-[11px] text-stone-500">
                    {slot.value ? 'Custom uploaded asset' : 'Architectural default / hidden'}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <label className="inline-flex cursor-pointer items-center gap-1 border border-stone-300 px-2.5 py-1.5 text-xs font-medium hover:bg-stone-50">
                  <Upload className="h-3 w-3" />
                  <span>{busy === slot.key ? '...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadAsset(slot.key, f);
                    }}
                  />
                </label>
                {slot.value && (
                  <button
                    type="button"
                    onClick={() => void handleClearAsset(slot.key)}
                    className="cursor-pointer p-1.5 text-red-700 hover:bg-red-50"
                    aria-label={`Clear ${slot.label}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Section Visibility Controls */}
      <section className="space-y-4 border border-stone-200 bg-white p-5">
        <h3 className="border-b pb-2 font-semibold text-[#650E1B]">
          {t('admin.appearance.visibilitySection')}
        </h3>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {visibilityControls.map((ctrl) => (
            <label
              key={ctrl.key}
              className="flex cursor-pointer items-center gap-2.5 border border-stone-100 bg-stone-50/70 px-3 py-2.5 text-xs font-medium text-stone-800"
            >
              <input
                type="checkbox"
                checked={visibility[ctrl.key]}
                onChange={(e) =>
                  setVisibility((prev) => ({ ...prev, [ctrl.key]: e.target.checked }))
                }
                className="h-4 w-4 accent-[#650E1B]"
              />
              <span>{ctrl.label}</span>
            </label>
          ))}
        </div>
      </section>
    </form>
  );
};
