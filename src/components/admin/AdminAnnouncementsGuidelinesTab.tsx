import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { deleteEditionRow, saveEditionRow } from '../../services/adminService';
import type { AnnouncementRecord, FaqRecord, GuidelineRecord } from '../../types/database';

interface AdminAnnouncementsGuidelinesTabProps {
  mode: 'announcements' | 'guidelines_faqs';
  eventId: string;
  announcements: AnnouncementRecord[];
  guidelines: GuidelineRecord[];
  faqs: FaqRecord[];
  onRefresh: () => Promise<void>;
}

export const AdminAnnouncementsGuidelinesTab: React.FC<
  AdminAnnouncementsGuidelinesTabProps
> = ({ mode, eventId, announcements, guidelines, faqs, onRefresh }) => {
  const [busy, setBusy] = useState(false);

  const [newNotice, setNewNotice] = useState({
    title_mr: '',
    title_en: '',
    message_mr: '',
    message_en: '',
    priority: 'normal' as 'normal' | 'important' | 'urgent',
  });

  const [newGuideline, setNewGuideline] = useState({
    category: 'general' as GuidelineRecord['category'],
    title_mr: '',
    title_en: '',
    body_mr: '',
    body_en: '',
  });

  const [newFaq, setNewFaq] = useState({
    question_mr: '',
    question_en: '',
    answer_mr: '',
    answer_en: '',
  });

  if (mode === 'announcements') {
    const handleAddAnnouncement = async (e: React.FormEvent) => {
      e.preventDefault();
      setBusy(true);
      try {
        await saveEditionRow<AnnouncementRecord>('announcements', eventId, {
          ...newNotice,
          is_active: true,
        });
        setNewNotice({
          title_mr: '',
          title_en: '',
          message_mr: '',
          message_en: '',
          priority: 'normal',
        });
        await onRefresh();
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="space-y-6">
        <div className="bg-white border border-stone-200 p-5">
          <h2 className="text-lg font-bold text-[#650E1B]">Official Announcements</h2>
          <p className="text-xs text-stone-500">
            Active announcements appear prominently on the public site; when none are active, the block hides automatically.
          </p>
        </div>

        <div className="bg-white border border-stone-200 divide-y">
          {announcements.length === 0 ? (
            <p className="p-5 text-sm text-stone-500">No announcements published yet.</p>
          ) : (
            announcements.map((a) => (
              <div key={a.id} className="p-4 flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-stone-100 border">
                      {a.priority}
                    </span>
                    <span className="font-semibold text-sm text-[#650E1B]">{a.title_en}</span>
                    <span className="text-xs text-stone-500">({a.title_mr})</span>
                  </div>
                  <p className="text-xs text-stone-600">{a.message_en}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void saveEditionRow<AnnouncementRecord>('announcements', eventId, {
                        id: a.id,
                        is_active: !a.is_active,
                      }).then(onRefresh)
                    }
                    className={`px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                      a.is_active
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-stone-100 text-stone-500 border-stone-200'
                    }`}
                  >
                    {a.is_active ? 'Active' : 'Inactive'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void deleteEditionRow('announcements', eventId, a.id).then(onRefresh)
                    }
                    className="text-red-700 p-1.5 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAddAnnouncement} className="bg-white border border-stone-200 p-5 space-y-4">
          <h3 className="font-bold text-stone-800">Publish New Announcement</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Title (Marathi)"
              value={newNotice.title_mr}
              onChange={(e) => setNewNotice({ ...newNotice, title_mr: e.target.value })}
              className="min-h-[40px] border border-stone-300 px-3 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Title (English)"
              value={newNotice.title_en}
              onChange={(e) => setNewNotice({ ...newNotice, title_en: e.target.value })}
              className="min-h-[40px] border border-stone-300 px-3 text-sm"
            />
            <textarea
              required
              rows={2}
              placeholder="Message (Marathi)"
              value={newNotice.message_mr}
              onChange={(e) => setNewNotice({ ...newNotice, message_mr: e.target.value })}
              className="border border-stone-300 p-2.5 text-sm"
            />
            <textarea
              required
              rows={2}
              placeholder="Message (English)"
              value={newNotice.message_en}
              onChange={(e) => setNewNotice({ ...newNotice, message_en: e.target.value })}
              className="border border-stone-300 p-2.5 text-sm"
            />
            <select
              value={newNotice.priority}
              onChange={(e) =>
                setNewNotice({
                  ...newNotice,
                  priority: e.target.value as 'normal' | 'important' | 'urgent',
                })
              }
              className="min-h-[40px] border border-stone-300 px-3 text-sm bg-white"
            >
              <option value="normal">Normal Update</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent Notice</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 bg-[#650E1B] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Announcement</span>
          </button>
        </form>
      </div>
    );
  }

  // Guidelines & FAQs
  const handleAddGuideline = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveEditionRow<GuidelineRecord>('guidelines', eventId, {
        ...newGuideline,
        is_published: true,
        display_order: guidelines.length + 1,
      });
      setNewGuideline({ category: 'general', title_mr: '', title_en: '', body_mr: '', body_en: '' });
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveEditionRow<FaqRecord>('faqs', eventId, {
        ...newFaq,
        is_published: true,
        display_order: faqs.length + 1,
      });
      setNewFaq({ question_mr: '', question_en: '', answer_mr: '', answer_en: '' });
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Guidelines */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#650E1B]">Padayatra Guidelines</h2>
        <div className="divide-y border">
          {guidelines.length === 0 ? (
            <p className="p-4 text-sm text-stone-500">No guidelines added yet.</p>
          ) : (
            guidelines.map((g) => (
              <div key={g.id} className="p-3.5 flex items-start justify-between gap-4 text-sm">
                <div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-stone-100 mr-2">
                    {g.category}
                  </span>
                  <span className="font-semibold text-[#650E1B]">{g.title_en}</span>
                  <p className="text-xs text-stone-600 mt-1">{g.body_en}</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void deleteEditionRow('guidelines', eventId, g.id).then(onRefresh)}
                  className="text-red-700 p-1.5 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAddGuideline} className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          <select
            value={newGuideline.category}
            onChange={(e) =>
              setNewGuideline({
                ...newGuideline,
                category: e.target.value as GuidelineRecord['category'],
              })
            }
            className="min-h-[38px] border border-stone-300 px-3 text-sm bg-white md:col-span-2 max-w-xs"
          >
            <option value="general">General</option>
            <option value="health">Health</option>
            <option value="discipline">Discipline</option>
            <option value="safety">Safety</option>
          </select>
          <input
            type="text"
            required
            placeholder="Title (Marathi)"
            value={newGuideline.title_mr}
            onChange={(e) => setNewGuideline({ ...newGuideline, title_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Title (English)"
            value={newGuideline.title_en}
            onChange={(e) => setNewGuideline({ ...newGuideline, title_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder="Description (Marathi)"
            value={newGuideline.body_mr}
            onChange={(e) => setNewGuideline({ ...newGuideline, body_mr: e.target.value })}
            className="border border-stone-300 p-2.5 text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder="Description (English)"
            value={newGuideline.body_en}
            onChange={(e) => setNewGuideline({ ...newGuideline, body_en: e.target.value })}
            className="border border-stone-300 p-2.5 text-sm"
          />
          <div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 bg-[#650E1B] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Guideline</span>
            </button>
          </div>
        </form>
      </section>

      {/* FAQs */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#650E1B]">Frequently Asked Questions</h2>
        <div className="divide-y border">
          {faqs.length === 0 ? (
            <p className="p-4 text-sm text-stone-500">No FAQs added yet.</p>
          ) : (
            faqs.map((f) => (
              <div key={f.id} className="p-3.5 flex items-start justify-between gap-4 text-sm">
                <div>
                  <p className="font-semibold text-[#650E1B]">{f.question_en}</p>
                  <p className="text-xs text-stone-600 mt-1">{f.answer_en}</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void deleteEditionRow('faqs', eventId, f.id).then(onRefresh)}
                  className="text-red-700 p-1.5 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAddFaq} className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          <input
            type="text"
            required
            placeholder="Question (Marathi)"
            value={newFaq.question_mr}
            onChange={(e) => setNewFaq({ ...newFaq, question_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Question (English)"
            value={newFaq.question_en}
            onChange={(e) => setNewFaq({ ...newFaq, question_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder="Answer (Marathi)"
            value={newFaq.answer_mr}
            onChange={(e) => setNewFaq({ ...newFaq, answer_mr: e.target.value })}
            className="border border-stone-300 p-2.5 text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder="Answer (English)"
            value={newFaq.answer_en}
            onChange={(e) => setNewFaq({ ...newFaq, answer_en: e.target.value })}
            className="border border-stone-300 p-2.5 text-sm"
          />
          <div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 bg-[#650E1B] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add FAQ</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
