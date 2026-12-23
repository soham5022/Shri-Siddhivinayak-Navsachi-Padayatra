import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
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
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'mr';
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await fn();
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('admin.saveError'));
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'announcements') {
    const handleAddAnnouncement = (e: React.FormEvent) => {
      e.preventDefault();
      void runAction(async () => {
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
      });
    };

    return (
      <div className="space-y-6">
        <div className="bg-white border border-stone-200 p-5">
          <h2 className="text-lg font-bold text-[#650E1B]">{t('admin.announcements.title')}</h2>
          <p className="text-xs text-stone-500">{t('admin.announcements.subtitle')}</p>
        </div>

        {errorMsg && (
          <div role="alert" className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
            {errorMsg}
          </div>
        )}

        <div className="bg-white border border-stone-200 divide-y">
          {announcements.length === 0 ? (
            <p className="p-5 text-sm text-stone-500">{t('admin.announcements.empty')}</p>
          ) : (
            announcements.map((a) => (
              <div key={a.id} className="p-4 flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-stone-100 border">
                      {a.priority}
                    </span>
                    <span className="font-semibold text-sm text-[#650E1B]">
                      {lang === 'mr' ? a.title_mr : a.title_en}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600">
                    {lang === 'mr' ? a.message_mr : a.message_en}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void runAction(async () => {
                        await saveEditionRow<AnnouncementRecord>('announcements', eventId, {
                          id: a.id,
                          is_active: !a.is_active,
                        });
                      })
                    }
                    className={`px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                      a.is_active
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-stone-100 text-stone-500 border-stone-200'
                    }`}
                  >
                    {a.is_active ? t('admin.announcements.published') : t('admin.announcements.hidden')}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={t('admin.common.delete')}
                    onClick={() =>
                      void runAction(async () => {
                        await deleteEditionRow('announcements', eventId, a.id);
                      })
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
          <h3 className="font-bold text-stone-800">{t('admin.announcements.addBtn')}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder={t('admin.announcements.titleMr')}
              value={newNotice.title_mr}
              onChange={(e) => setNewNotice({ ...newNotice, title_mr: e.target.value })}
              className="min-h-[40px] border border-stone-300 px-3 text-sm"
            />
            <input
              type="text"
              required
              placeholder={t('admin.announcements.titleEn')}
              value={newNotice.title_en}
              onChange={(e) => setNewNotice({ ...newNotice, title_en: e.target.value })}
              className="min-h-[40px] border border-stone-300 px-3 text-sm"
            />
            <textarea
              required
              rows={2}
              placeholder={t('admin.announcements.contentMr')}
              value={newNotice.message_mr}
              onChange={(e) => setNewNotice({ ...newNotice, message_mr: e.target.value })}
              className="border border-stone-300 p-2.5 text-sm"
            />
            <textarea
              required
              rows={2}
              placeholder={t('admin.announcements.contentEn')}
              value={newNotice.message_en}
              onChange={(e) => setNewNotice({ ...newNotice, message_en: e.target.value })}
              className="border border-stone-300 p-2.5 text-sm"
            />
            <select
              aria-label="Priority"
              value={newNotice.priority}
              onChange={(e) =>
                setNewNotice({
                  ...newNotice,
                  priority: e.target.value as 'normal' | 'important' | 'urgent',
                })
              }
              className="min-h-[40px] border border-stone-300 px-3 text-sm bg-white"
            >
              <option value="normal">{lang === 'mr' ? 'सामान्य सूचना' : 'Normal Update'}</option>
              <option value="important">{lang === 'mr' ? 'महत्त्वाची' : 'Important'}</option>
              <option value="urgent">{lang === 'mr' ? 'तातडीची सूचना' : 'Urgent Notice'}</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 bg-[#650E1B] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('admin.announcements.addBtn')}</span>
          </button>
        </form>
      </div>
    );
  }

  // Guidelines & FAQs
  const handleAddGuideline = (e: React.FormEvent) => {
    e.preventDefault();
    void runAction(async () => {
      await saveEditionRow<GuidelineRecord>('guidelines', eventId, {
        ...newGuideline,
        is_published: true,
        display_order: guidelines.length + 1,
      });
      setNewGuideline({ category: 'general', title_mr: '', title_en: '', body_mr: '', body_en: '' });
    });
  };

  const handleAddFaq = (e: React.FormEvent) => {
    e.preventDefault();
    void runAction(async () => {
      await saveEditionRow<FaqRecord>('faqs', eventId, {
        ...newFaq,
        is_published: true,
        display_order: faqs.length + 1,
      });
      setNewFaq({ question_mr: '', question_en: '', answer_mr: '', answer_en: '' });
    });
  };

  return (
    <div className="space-y-8">
      {errorMsg && (
        <div role="alert" className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {errorMsg}
        </div>
      )}

      {/* Guidelines */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#650E1B]">{t('admin.guidelinesFaqs.guidelinesTitle')}</h2>
          <p className="text-xs text-stone-500">{t('admin.guidelinesFaqs.guidelinesSubtitle')}</p>
        </div>
        <div className="divide-y border">
          {guidelines.length === 0 ? (
            <p className="p-4 text-sm text-stone-500">{t('admin.guidelinesFaqs.noGuidelines')}</p>
          ) : (
            guidelines.map((g) => (
              <div key={g.id} className="p-3.5 flex items-start justify-between gap-4 text-sm">
                <div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-stone-100 mr-2">
                    {g.category}
                  </span>
                  <span className="font-semibold text-[#650E1B]">
                    {lang === 'mr' ? g.title_mr : g.title_en}
                  </span>
                  <p className="text-xs text-stone-600 mt-1">
                    {lang === 'mr' ? g.body_mr : g.body_en}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={t('admin.common.delete')}
                  onClick={() =>
                    void runAction(async () => {
                      await deleteEditionRow('guidelines', eventId, g.id);
                    })
                  }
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
            aria-label="Category"
            value={newGuideline.category}
            onChange={(e) =>
              setNewGuideline({
                ...newGuideline,
                category: e.target.value as GuidelineRecord['category'],
              })
            }
            className="min-h-[38px] border border-stone-300 px-3 text-sm bg-white md:col-span-2 max-w-xs"
          >
            <option value="general">{lang === 'mr' ? 'सामान्य' : 'General'}</option>
            <option value="health">{lang === 'mr' ? 'आरोग्य' : 'Health'}</option>
            <option value="discipline">{lang === 'mr' ? 'शिस्त' : 'Discipline'}</option>
            <option value="safety">{lang === 'mr' ? 'सुरक्षा' : 'Safety'}</option>
          </select>
          <input
            type="text"
            required
            placeholder={t('admin.guidelinesFaqs.guidelineTitleMr')}
            value={newGuideline.title_mr}
            onChange={(e) => setNewGuideline({ ...newGuideline, title_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder={t('admin.guidelinesFaqs.guidelineTitleEn')}
            value={newGuideline.title_en}
            onChange={(e) => setNewGuideline({ ...newGuideline, title_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder={t('admin.guidelinesFaqs.guidelineBodyMr')}
            value={newGuideline.body_mr}
            onChange={(e) => setNewGuideline({ ...newGuideline, body_mr: e.target.value })}
            className="border border-stone-300 p-2.5 text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder={t('admin.guidelinesFaqs.guidelineBodyEn')}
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
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('admin.guidelinesFaqs.addGuidelineBtn')}</span>
            </button>
          </div>
        </form>
      </section>

      {/* FAQs */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#650E1B]">{t('admin.guidelinesFaqs.faqsTitle')}</h2>
          <p className="text-xs text-stone-500">{t('admin.guidelinesFaqs.faqsSubtitle')}</p>
        </div>
        <div className="divide-y border">
          {faqs.length === 0 ? (
            <p className="p-4 text-sm text-stone-500">{t('admin.guidelinesFaqs.noFaqs')}</p>
          ) : (
            faqs.map((f) => (
              <div key={f.id} className="p-3.5 flex items-start justify-between gap-4 text-sm">
                <div>
                  <p className="font-semibold text-[#650E1B]">
                    {lang === 'mr' ? f.question_mr : f.question_en}
                  </p>
                  <p className="text-xs text-stone-600 mt-1">
                    {lang === 'mr' ? f.answer_mr : f.answer_en}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={t('admin.common.delete')}
                  onClick={() =>
                    void runAction(async () => {
                      await deleteEditionRow('faqs', eventId, f.id);
                    })
                  }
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
            placeholder={t('admin.guidelinesFaqs.questionMr')}
            value={newFaq.question_mr}
            onChange={(e) => setNewFaq({ ...newFaq, question_mr: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder={t('admin.guidelinesFaqs.questionEn')}
            value={newFaq.question_en}
            onChange={(e) => setNewFaq({ ...newFaq, question_en: e.target.value })}
            className="min-h-[38px] border border-stone-300 px-3 text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder={t('admin.guidelinesFaqs.answerMr')}
            value={newFaq.answer_mr}
            onChange={(e) => setNewFaq({ ...newFaq, answer_mr: e.target.value })}
            className="border border-stone-300 p-2.5 text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder={t('admin.guidelinesFaqs.answerEn')}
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
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('admin.guidelinesFaqs.addFaqBtn')}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
