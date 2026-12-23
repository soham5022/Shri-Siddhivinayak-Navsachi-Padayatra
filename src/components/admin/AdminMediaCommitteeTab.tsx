import React, { useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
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

export const AdminMediaCommitteeTab: React.FC<AdminMediaCommitteeTabProps> = ({
  eventId,
  settings,
  gallery,
  organizers,
  onRefresh,
}) => {
  const [busy, setBusy] = useState(false);

  const [galleryForm, setGalleryForm] = useState({
    image_url: '',
    storage_path: '',
    alt_mr: '',
    alt_en: '',
    caption_mr: '',
    caption_en: '',
    edition_year_label: '',
  });

  const [memberForm, setMemberForm] = useState({
    name_mr: '',
    name_en: '',
    designation_mr: '',
    designation_en: '',
    contact_phone: '',
    photo_url: '',
    photo_storage_path: '',
  });

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const uploaded = await uploadEventMedia(eventId, 'gallery', file);
      setGalleryForm((prev) => ({
        ...prev,
        image_url: uploaded.publicUrl,
        storage_path: uploaded.storagePath,
      }));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galleryForm.image_url) return;
    setBusy(true);
    try {
      await saveEditionRow<GalleryItemRecord>('gallery', eventId, {
        image_url: galleryForm.image_url,
        storage_path: galleryForm.storage_path || null,
        alt_mr: galleryForm.alt_mr.trim(),
        alt_en: galleryForm.alt_en.trim(),
        caption_mr: galleryForm.caption_mr.trim() || null,
        caption_en: galleryForm.caption_en.trim() || null,
        edition_year_label: galleryForm.edition_year_label.trim() || null,
        is_published: true,
        display_order: gallery.length + 1,
      });
      setGalleryForm({
        image_url: '',
        storage_path: '',
        alt_mr: '',
        alt_en: '',
        caption_mr: '',
        caption_en: '',
        edition_year_label: '',
      });
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGallery = async (item: GalleryItemRecord) => {
    setBusy(true);
    try {
      if (item.storage_path) {
        await deleteEventMedia(item.storage_path);
      }
      await deleteEditionRow('gallery', eventId, item.id);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleMemberPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const uploaded = await uploadEventMedia(eventId, 'organizers', file);
      setMemberForm((prev) => ({
        ...prev,
        photo_url: uploaded.publicUrl,
        photo_storage_path: uploaded.storagePath,
      }));
    } finally {
      setBusy(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveEditionRow<OrganizerRecord>('organizers', eventId, {
        name_mr: memberForm.name_mr.trim(),
        name_en: memberForm.name_en.trim(),
        designation_mr: memberForm.designation_mr.trim(),
        designation_en: memberForm.designation_en.trim(),
        contact_phone: memberForm.contact_phone.trim() || null,
        photo_url: memberForm.photo_url || null,
        photo_storage_path: memberForm.photo_storage_path || null,
        is_published: true,
        display_order: organizers.length + 1,
      });
      setMemberForm({
        name_mr: '',
        name_en: '',
        designation_mr: '',
        designation_en: '',
        contact_phone: '',
        photo_url: '',
        photo_storage_path: '',
      });
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Committee Management */}
      <section className="bg-white border border-stone-200 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-3">
          <div>
            <h2 className="text-lg font-bold text-[#650E1B]">Organizing Committee Management</h2>
            <p className="text-xs text-stone-500">
              Enable Committee Confirmed only once official organizer names & roles are finalized.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              disabled={busy}
              checked={settings.committee_confirmed}
              onChange={(e) =>
                void upsertEventSettings(eventId, { committee_confirmed: e.target.checked }).then(
                  onRefresh
                )
              }
            />
            <span>Committee Roster Confirmed & Visible</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {organizers.map((m) => (
            <div key={m.id} className="border p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {m.photo_url && (
                  <img
                    src={m.photo_url}
                    alt={m.name_en}
                    className="h-12 w-12 rounded-full object-cover border"
                  />
                )}
                <div>
                  <p className="font-semibold text-sm text-[#650E1B]">{m.name_en}</p>
                  <p className="text-xs text-stone-500">{m.designation_en}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void deleteEditionRow('organizers', eventId, m.id).then(onRefresh)}
                className="text-red-700 p-1.5 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <input
            type="text"
            required
            placeholder="Member Name (Marathi)"
            value={memberForm.name_mr}
            onChange={(e) => setMemberForm({ ...memberForm, name_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Member Name (English)"
            value={memberForm.name_en}
            onChange={(e) => setMemberForm({ ...memberForm, name_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Designation (Marathi)"
            value={memberForm.designation_mr}
            onChange={(e) => setMemberForm({ ...memberForm, designation_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Designation (English)"
            value={memberForm.designation_en}
            onChange={(e) => setMemberForm({ ...memberForm, designation_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="tel"
            placeholder="Contact Phone (Optional)"
            value={memberForm.contact_phone}
            onChange={(e) => setMemberForm({ ...memberForm, contact_phone: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <label className="inline-flex items-center gap-2 border border-stone-300 px-3 py-2 text-xs font-medium cursor-pointer bg-stone-50">
            <Upload className="h-4 w-4 text-[#E87524]" />
            <span>{memberForm.photo_url ? 'Portrait Uploaded' : 'Upload Portrait (Optional)'}</span>
            <input type="file" accept="image/*" onChange={handleMemberPhotoUpload} className="hidden" />
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 bg-[#650E1B] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Committee Member</span>
            </button>
          </div>
        </form>
      </section>

      {/* Authentic Gallery Management */}
      <section className="bg-white border border-stone-200 p-5 space-y-5">
        <div>
          <h2 className="text-lg font-bold text-[#650E1B]">Authentic Event Gallery</h2>
          <p className="text-xs text-stone-500">
            Upload real event photographs to Supabase Storage. The public Gallery section automatically stays hidden until at least one photo is published.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {gallery.map((g) => (
            <div key={g.id} className="border p-2.5 space-y-2">
              <img
                src={g.image_url}
                alt={g.alt_en}
                className="aspect-[4/3] w-full object-cover bg-stone-100"
              />
              <div className="flex items-center justify-between text-xs">
                <span className="truncate font-medium">{g.caption_en || g.alt_en}</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDeleteGallery(g)}
                  className="text-red-700 p-1 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSaveGallery} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t">
          <label className="inline-flex items-center gap-2 border border-dashed border-[#C9A24D] bg-[#FFF8ED] px-4 py-2.5 text-xs font-semibold text-[#650E1B] cursor-pointer">
            <Upload className="h-4 w-4 text-[#E87524]" />
            <span>{galleryForm.image_url ? 'Image Ready' : 'Upload Photo to Storage'}</span>
            <input type="file" accept="image/*" onChange={handleGalleryUpload} className="hidden" />
          </label>
          <input
            type="url"
            required
            placeholder="Or paste verified photo URL"
            value={galleryForm.image_url}
            onChange={(e) => setGalleryForm({ ...galleryForm, image_url: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Alt Text (Marathi)"
            value={galleryForm.alt_mr}
            onChange={(e) => setGalleryForm({ ...galleryForm, alt_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Alt Text (English)"
            value={galleryForm.alt_en}
            onChange={(e) => setGalleryForm({ ...galleryForm, alt_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Caption (Marathi, optional)"
            value={galleryForm.caption_mr}
            onChange={(e) => setGalleryForm({ ...galleryForm, caption_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Caption (English, optional)"
            value={galleryForm.caption_en}
            onChange={(e) => setGalleryForm({ ...galleryForm, caption_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy || !galleryForm.image_url}
              className="inline-flex items-center gap-1.5 bg-[#650E1B] px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Publish Photo</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
