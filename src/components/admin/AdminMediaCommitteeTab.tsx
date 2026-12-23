import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  FileImage,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  deleteEditionRow,
  deleteEventMedia,
  saveEditionRow,
  uploadEventMedia,
  upsertEventSettings,
} from '../../services/adminService';
import type { EventSettings, GalleryItemRecord, OrganizerRecord } from '../../types/database';

interface AdminMediaCommitteeTabProps {
  eventId: string;
  settings: EventSettings;
  gallery: GalleryItemRecord[];
  organizers: OrganizerRecord[];
  onRefresh: () => Promise<void>;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

type CentralSlotKey =
  | 'founder_photo_url'
  | 'hero_image_url'
  | 'about_image_url'
  | 'start_temple_image_url'
  | 'destination_temple_image_url'
  | 'foundation_logo_url'
  | 'social_share_image_url';

export const AdminMediaCommitteeTab: React.FC<AdminMediaCommitteeTabProps> = ({
  eventId,
  settings,
  gallery,
  organizers,
  onRefresh,
}) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'mr';

  const [newMember, setNewMember] = useState({
    name_mr: '',
    name_en: '',
    designation_mr: '',
    designation_en: '',
    contact_phone: '',
  });
  const [captionMr, setCaptionMr] = useState('');
  const [captionEn, setCaptionEn] = useState('');
  const [yearLabel, setYearLabel] = useState('2026');
  const [galleryFile, setGalleryFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const validateImageFile = (file: File): string | null => {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return t('admin.mediaCommittee.uploadErrorType');
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return t('admin.mediaCommittee.uploadErrorSize');
    }
    return null;
  };

  const handlePosterUpload = async (file: File) => {
    const errText = validateImageFile(file);
    if (errText) {
      setFeedback({ type: 'err', text: errText });
      return;
    }
    setBusy('poster');
    setFeedback(null);
    try {
      const uploaded = await uploadEventMedia(eventId, 'posters', file);
      await upsertEventSettings(eventId, {
        poster_image_url: uploaded.publicUrl,
        poster_storage_path: uploaded.storagePath,
      });
      await onRefresh();
      setFeedback({ type: 'ok', text: t('admin.saveSuccess') });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : t('admin.saveError') });
    } finally {
      setBusy(null);
    }
  };

  const handleTogglePosterPublished = async () => {
    setBusy('poster-toggle');
    setFeedback(null);
    try {
      await upsertEventSettings(eventId, {
        poster_published: !settings.poster_published,
      });
      await onRefresh();
      setFeedback({ type: 'ok', text: t('admin.saveSuccess') });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : t('admin.saveError') });
    } finally {
      setBusy(null);
    }
  };

  const handleCentralSlotUpload = async (slot: CentralSlotKey, file: File) => {
    const errText = validateImageFile(file);
    if (errText) {
      setFeedback({ type: 'err', text: errText });
      return;
    }
    setBusy(slot);
    setFeedback(null);
    try {
      const uploaded = await uploadEventMedia(eventId, 'assets', file);
      await upsertEventSettings(eventId, {
        [slot]: uploaded.publicUrl,
      } as Partial<EventSettings>);
      await onRefresh();
      setFeedback({ type: 'ok', text: t('admin.saveSuccess') });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : t('admin.saveError') });
    } finally {
      setBusy(null);
    }
  };

  const handleClearCentralSlot = async (slot: CentralSlotKey) => {
    setBusy(slot);
    setFeedback(null);
    try {
      await upsertEventSettings(eventId, { [slot]: null } as Partial<EventSettings>);
      await onRefresh();
      setFeedback({ type: 'ok', text: t('admin.saveSuccess') });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : t('admin.saveError') });
    } finally {
      setBusy(null);
    }
  };

  const handleUploadGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galleryFile) return;
    const errText = validateImageFile(galleryFile);
    if (errText) {
      setFeedback({ type: 'err', text: errText });
      return;
    }
    setBusy('gallery');
    setFeedback(null);
    try {
      const uploaded = await uploadEventMedia(eventId, 'gallery', galleryFile);
      await saveEditionRow<GalleryItemRecord>('gallery', eventId, {
        storage_path: uploaded.storagePath,
        image_url: uploaded.publicUrl,
        alt_mr: captionMr.trim() || 'पदयात्रा छायाचित्र',
        alt_en: captionEn.trim() || 'Padayatra photograph',
        caption_mr: captionMr.trim() || null,
        caption_en: captionEn.trim() || null,
        edition_year_label: yearLabel.trim() || null,
        is_published: true,
        display_order: gallery.length + 1,
      });
      setGalleryFile(null);
      setCaptionMr('');
      setCaptionEn('');
      await onRefresh();
      setFeedback({ type: 'ok', text: t('admin.mediaCommittee.uploadSuccess') });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : t('admin.saveError') });
    } finally {
      setBusy(null);
    }
  };

  const handleAddOrganizer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMember.name_mr.trim() || !newMember.name_en.trim()) return;
    setBusy('organizer');
    try {
      await saveEditionRow<OrganizerRecord>('organizers', eventId, {
        name_mr: newMember.name_mr.trim(),
        name_en: newMember.name_en.trim(),
        designation_mr: newMember.designation_mr.trim(),
        designation_en: newMember.designation_en.trim(),
        contact_phone: newMember.contact_phone.trim() || null,
        is_published: true,
        display_order: organizers.length + 1,
      });
      setNewMember({
        name_mr: '',
        name_en: '',
        designation_mr: '',
        designation_en: '',
        contact_phone: '',
      });
      await onRefresh();
    } finally {
      setBusy(null);
    }
  };

  const assetSlots: Array<{ key: CentralSlotKey; label: string; value: string | null | undefined }> = [
    { key: 'founder_photo_url', label: t('admin.mediaCommittee.slotFounder'), value: settings.founder_photo_url },
    { key: 'hero_image_url', label: t('admin.mediaCommittee.slotHero'), value: settings.hero_image_url },
    { key: 'about_image_url', label: t('admin.mediaCommittee.slotAbout'), value: settings.about_image_url },
    { key: 'start_temple_image_url', label: t('admin.mediaCommittee.slotStartTemple'), value: settings.start_temple_image_url },
    { key: 'destination_temple_image_url', label: t('admin.mediaCommittee.slotDestTemple'), value: settings.destination_temple_image_url },
    { key: 'foundation_logo_url', label: t('admin.mediaCommittee.slotLogo'), value: settings.foundation_logo_url },
    { key: 'social_share_image_url', label: t('admin.mediaCommittee.slotShare'), value: settings.social_share_image_url },
  ];

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="alert"
          className={`p-3.5 text-sm flex items-center gap-2 border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-red-50 border-red-300 text-red-900'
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

      {/* 1. Official Invitation Poster Approval */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#650E1B]">
              {t('admin.mediaCommittee.posterTitle')}
            </h2>
            <p className="text-xs text-stone-500">{t('admin.mediaCommittee.posterSubtitle')}</p>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.poster_published)}
              disabled={busy === 'poster-toggle'}
              onChange={() => void handleTogglePosterPublished()}
              className="h-4 w-4 accent-[#650E1B]"
            />
            <span>{t('admin.mediaCommittee.posterPublished')}</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {settings.poster_image_url ? (
            <img
              src={settings.poster_image_url}
              alt="Invitation Poster"
              className="h-28 w-24 border border-stone-300 object-cover"
            />
          ) : (
            <div className="flex h-28 w-24 items-center justify-center border border-dashed border-stone-300 bg-stone-50 text-stone-400">
              <FileImage className="h-6 w-6" />
            </div>
          )}

          <label className="inline-flex cursor-pointer items-center gap-2 bg-[#650E1B] px-4 py-2 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710]">
            <Upload className="h-3.5 w-3.5 text-[#E87524]" />
            <span>
              {busy === 'poster' ? t('admin.mediaCommittee.uploading') : t('admin.mediaCommittee.posterUploadBtn')}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handlePosterUpload(file);
              }}
            />
          </label>
        </div>
      </section>

      {/* 2. Centralized Photography Slots */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#650E1B]">
            {t('admin.mediaCommittee.centralAssetsTitle')}
          </h3>
          <p className="text-xs text-stone-500">{t('admin.mediaCommittee.centralAssetsSubtitle')}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assetSlots.map((slot) => (
            <div key={slot.key} className="border border-stone-200 p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {slot.value ? (
                  <img
                    src={slot.value}
                    alt={slot.label}
                    className="h-12 w-12 shrink-0 border border-stone-300 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-dashed border-stone-300 bg-stone-50 text-stone-400">
                    <FileImage className="h-4 w-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-stone-800 truncate">{slot.label}</p>
                  <p className="text-[11px] text-stone-500 truncate">
                    {slot.value ? 'Custom uploaded' : 'Default / Architectural slot'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <label className="inline-flex cursor-pointer items-center gap-1 border border-stone-300 px-2.5 py-1.5 text-xs font-medium hover:bg-stone-50">
                  <Upload className="h-3 w-3" />
                  <span>{busy === slot.key ? '...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleCentralSlotUpload(slot.key, f);
                    }}
                  />
                </label>
                {slot.value && (
                  <button
                    type="button"
                    onClick={() => void handleClearCentralSlot(slot.key)}
                    className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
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

      {/* 3. Gallery Management */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#650E1B]">{t('admin.mediaCommittee.galleryTitle')}</h3>
          <p className="text-xs text-stone-500">{t('admin.mediaCommittee.gallerySubtitle')}</p>
        </div>

        <form onSubmit={(e) => void handleUploadGallery(e)} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              {t('admin.mediaCommittee.uploadFileLabel')}
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setGalleryFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              {t('admin.mediaCommittee.captionMr')}
            </label>
            <input
              type="text"
              value={captionMr}
              onChange={(e) => setCaptionMr(e.target.value)}
              className="w-full min-h-[38px] border border-stone-300 px-2.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              {t('admin.mediaCommittee.captionEn')}
            </label>
            <input
              type="text"
              value={captionEn}
              onChange={(e) => setCaptionEn(e.target.value)}
              className="w-full min-h-[38px] border border-stone-300 px-2.5 text-xs"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={yearLabel}
              onChange={(e) => setYearLabel(e.target.value)}
              placeholder={t('admin.mediaCommittee.yearLabel')}
              className="w-24 min-h-[38px] border border-stone-300 px-2 text-xs"
            />
            <button
              type="submit"
              disabled={!galleryFile || busy === 'gallery'}
              className="inline-flex items-center gap-1.5 bg-[#650E1B] px-4 py-2 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710] disabled:opacity-50 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-[#E87524]" />
              <span>{t('admin.mediaCommittee.uploadBtn')}</span>
            </button>
          </div>
        </form>

        {gallery.length === 0 ? (
          <p className="text-xs text-stone-500">{t('admin.mediaCommittee.noGallery')}</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2">
            {gallery.map((g) => (
              <div key={g.id} className="border border-stone-200 p-2 space-y-2">
                <img src={g.image_url} alt={g.alt_en} className="aspect-square w-full object-cover" />
                <p className="text-xs font-medium truncate">
                  {(lang === 'mr' ? g.caption_mr : g.caption_en) || '—'}
                </p>
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={async () => {
                      await saveEditionRow<GalleryItemRecord>('gallery', eventId, {
                        id: g.id,
                        is_published: !g.is_published,
                      });
                      await onRefresh();
                    }}
                    className="inline-flex items-center gap-1 text-stone-700 hover:underline cursor-pointer"
                  >
                    {g.is_published ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    <span>{g.is_published ? t('admin.common.visible') : t('admin.common.hidden')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (g.storage_path) {
                        try {
                          await deleteEventMedia(g.storage_path);
                        } catch {
                          // Best effort cleanup
                        }
                      }
                      await deleteEditionRow('gallery', eventId, g.id);
                      await onRefresh();
                    }}
                    className="text-red-700 hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Committee Members */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#650E1B]">{t('admin.mediaCommittee.committeeTitle')}</h3>
          <p className="text-xs text-stone-500">{t('admin.mediaCommittee.committeeSubtitle')}</p>
        </div>

        <form onSubmit={(e) => void handleAddOrganizer(e)} className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input
            type="text"
            placeholder={t('admin.mediaCommittee.memberNameMr')}
            value={newMember.name_mr}
            onChange={(e) => setNewMember({ ...newMember, name_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-2.5 text-xs"
          />
          <input
            type="text"
            placeholder={t('admin.mediaCommittee.memberNameEn')}
            value={newMember.name_en}
            onChange={(e) => setNewMember({ ...newMember, name_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-2.5 text-xs"
          />
          <input
            type="text"
            placeholder={t('admin.mediaCommittee.memberRoleMr')}
            value={newMember.designation_mr}
            onChange={(e) => setNewMember({ ...newMember, designation_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-2.5 text-xs"
          />
          <input
            type="text"
            placeholder={t('admin.mediaCommittee.memberRoleEn')}
            value={newMember.designation_en}
            onChange={(e) => setNewMember({ ...newMember, designation_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-2.5 text-xs"
          />
          <button
            type="submit"
            disabled={busy === 'organizer'}
            className="inline-flex items-center justify-center gap-1.5 bg-[#650E1B] px-3 py-2 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#E87524]" />
            <span>{t('admin.mediaCommittee.addMemberBtn')}</span>
          </button>
        </form>

        {organizers.length === 0 ? (
          <p className="text-xs text-stone-500">{t('admin.mediaCommittee.noCommittee')}</p>
        ) : (
          <div className="divide-y divide-stone-100 border border-stone-200">
            {organizers.map((m) => (
              <div key={m.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-stone-800">{m.name_mr}</span> ({m.name_en}) —{' '}
                  <span className="text-stone-600">{lang === 'mr' ? m.designation_mr : m.designation_en}</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteEditionRow('organizers', eventId, m.id);
                    await onRefresh();
                  }}
                  className="text-red-700 hover:underline cursor-pointer"
                >
                  {t('admin.common.delete')}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
