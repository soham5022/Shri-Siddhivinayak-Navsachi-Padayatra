import React, { useState } from 'react';
import { Archive, Copy, Globe, PlusCircle } from 'lucide-react';
import {
  cloneEventEdition,
  createBlankEdition,
  updateEventEdition,
} from '../../services/adminService';
import type { EditionRegistrationStatus, EventEdition } from '../../types/database';

interface AdminEditionsTabProps {
  events: EventEdition[];
  selectedEventId: string;
  onSelectEvent: (id: string) => void;
  onRefreshEvents: () => Promise<void>;
}

export const AdminEditionsTab: React.FC<AdminEditionsTabProps> = ({
  events,
  selectedEventId,
  onSelectEvent,
  onRefreshEvents,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [mode, setMode] = useState<'clone' | 'blank'>('clone');
  const [sourceId, setSourceId] = useState<string>(events[0]?.id ?? '');
  const [year, setYear] = useState(new Date().getFullYear() + 1);
  const [labelMr, setLabelMr] = useState('');
  const [titleMr, setTitleMr] = useState('॥ श्री सिद्धिविनायक नवसाची पदयात्रा ॥');
  const [titleEn, setTitleEn] = useState('॥ Shri Siddhivinayak Navsachi Padayatra ॥');
  const [copyFlags, setCopyFlags] = useState({
    settings: true,
    fields: true,
    route: true,
    schedule: false,
    guidelines: true,
    faqs: true,
    organizers: false,
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleCreateOrClone = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const slug = `padayatra-${year}`;
      const prefix = `SSNP-${year}`;
      const labelEn = String(year);
      const effectiveLabelMr = labelMr.trim() || labelEn;

      let newId = '';
      if (mode === 'clone' && sourceId) {
        newId = await cloneEventEdition({
          sourceEventId: sourceId,
          slug,
          editionYear: year,
          editionLabelMr: effectiveLabelMr,
          editionLabelEn: labelEn,
          titleMr,
          titleEn,
          passCodePrefix: prefix,
          copySettings: copyFlags.settings,
          copyFields: copyFlags.fields,
          copyRoute: copyFlags.route,
          copySchedule: copyFlags.schedule,
          copyGuidelines: copyFlags.guidelines,
          copyFaqs: copyFlags.faqs,
          copyOrganizers: copyFlags.organizers,
        });
      } else {
        const created = await createBlankEdition({
          slug,
          edition_year: year,
          edition_label_mr: effectiveLabelMr,
          edition_label_en: labelEn,
          title_mr: titleMr,
          title_en: titleEn,
          tagline_mr: 'श्रद्धेची वाट, भक्तीचा प्रवास, बाप्पाच्या चरणी संकल्प.',
          tagline_en: "A path of faith, a journey of devotion, a sacred sankalp at Bappa's feet.",
          pass_code_prefix: prefix,
        });
        newId = created.id;
      }

      await onRefreshEvents();
      if (newId) onSelectEvent(newId);
      setShowCreate(false);
      setMsg(`Edition ${year} created safely with isolated participant records.`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to create edition');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (id: string, updates: Partial<EventEdition>) => {
    setSaving(true);
    try {
      await updateEventEdition(id, updates);
      await onRefreshEvents();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#650E1B]">Annual Padayatra Editions</h2>
          <p className="text-xs text-stone-500">
            Participants, passes, attendance, and distributions remain strictly isolated per edition.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((prev) => !prev)}
          className="inline-flex items-center gap-2 bg-[#650E1B] px-4 py-2 text-xs font-semibold text-[#FFF8ED] hover:bg-[#440710] cursor-pointer"
        >
          <PlusCircle className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          <span>New Annual Edition</span>
        </button>
      </div>

      {msg && (
        <div className="border border-stone-300 bg-stone-50 px-4 py-3 text-sm text-stone-800">
          {msg}
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreateOrClone} className="bg-white border border-[#C9A24D] p-6 space-y-5">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setMode('clone')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border cursor-pointer ${
                mode === 'clone' ? 'bg-[#650E1B] text-white border-[#650E1B]' : 'border-stone-300'
              }`}
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy Non-Sensitive Config from Prior Edition</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('blank')}
              className={`px-3.5 py-2 text-xs font-semibold border cursor-pointer ${
                mode === 'blank' ? 'bg-[#650E1B] text-white border-[#650E1B]' : 'border-stone-300'
              }`}
            >
              Blank Edition
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Edition Year (Number)</label>
              <input
                type="number"
                required
                min={2025}
                max={2100}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Year Label (Marathi)</label>
              <input
                type="text"
                value={labelMr}
                onChange={(e) => setLabelMr(e.target.value)}
                placeholder="उदा. २०२८"
                className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Title (Marathi)</label>
              <input
                type="text"
                required
                value={titleMr}
                onChange={(e) => setTitleMr(e.target.value)}
                className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Title (English)</label>
              <input
                type="text"
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
              />
            </div>
          </div>

          {mode === 'clone' && (
            <div className="border-t pt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Source Edition to Copy From</label>
                <select
                  value={sourceId}
                  onChange={(e) => setSourceId(e.target.value)}
                  className="w-full max-w-sm min-h-[40px] border border-stone-300 px-3 text-sm bg-white"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.edition_year} — {ev.title_en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap gap-4 text-xs">
                {(
                  [
                    ['settings', 'Event Settings & Contact'],
                    ['fields', 'Registration Form Fields'],
                    ['route', 'Route Endpoints'],
                    ['schedule', 'Schedule (as unpublished)'],
                    ['guidelines', 'Guidelines'],
                    ['faqs', 'FAQs'],
                    ['organizers', 'Committee (as unpublished)'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={copyFlags[key]}
                      onChange={(e) =>
                        setCopyFlags((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="bg-[#650E1B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#440710] cursor-pointer"
            >
              {saving ? 'Creating...' : 'Create Edition'}
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="border border-stone-300 px-4 py-2 text-xs cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Editions List */}
      <div className="grid grid-cols-1 gap-4">
        {events.map((ev) => (
          <div
            key={ev.id}
            className={`bg-white border p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
              ev.id === selectedEventId ? 'border-[#650E1B] ring-1 ring-[#650E1B]' : 'border-stone-200'
            }`}
          >
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="font-bold text-lg text-[#650E1B]">{ev.edition_year}</span>
                <span className="font-mono text-xs bg-stone-100 px-2 py-0.5">{ev.pass_code_prefix}</span>
                {ev.is_current && (
                  <span className="text-[11px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5">
                    ACTIVE PUBLIC EDITION
                  </span>
                )}
                {ev.is_archived && (
                  <span className="text-[11px] font-semibold bg-slate-200 text-slate-700 px-2 py-0.5">
                    ARCHIVED
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-stone-800">{ev.title_en}</p>
              <p className="text-xs text-stone-500">{ev.title_mr}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectEvent(ev.id)}
                className="border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-50 cursor-pointer"
              >
                {ev.id === selectedEventId ? 'Managing Now' : 'Manage Edition'}
              </button>

              <select
                aria-label={`Registration status for ${ev.edition_year}`}
                disabled={saving || ev.is_archived}
                value={ev.registration_status}
                onChange={(e) =>
                  void handleUpdate(ev.id, {
                    registration_status: e.target.value as EditionRegistrationStatus,
                  })
                }
                className="border border-stone-300 px-2.5 py-1.5 text-xs font-semibold bg-white"
              >
                <option value="coming_soon">Reg: Coming Soon</option>
                <option value="open">Reg: Open</option>
                <option value="closed">Reg: Closed</option>
              </select>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleUpdate(ev.id, { is_published: !ev.is_published })}
                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                  ev.is_published
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-amber-300 bg-amber-50 text-amber-800'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                <span>{ev.is_published ? 'Published' : 'Unpublished'}</span>
              </button>

              {!ev.is_current && !ev.is_archived && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void handleUpdate(ev.id, { is_current: true, is_published: true })
                  }
                  className="bg-[#E87524] px-3 py-1.5 text-xs font-semibold text-[#302018] cursor-pointer"
                >
                  Set Current Public
                </button>
              )}

              {!ev.is_current && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void handleUpdate(ev.id, {
                      is_archived: !ev.is_archived,
                      registration_status: !ev.is_archived ? 'closed' : ev.registration_status,
                    })
                  }
                  className="inline-flex items-center gap-1 border border-stone-300 px-3 py-1.5 text-xs text-stone-700 cursor-pointer"
                >
                  <Archive className="h-3.5 w-3.5" />
                  <span>{ev.is_archived ? 'Unarchive' : 'Archive'}</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
