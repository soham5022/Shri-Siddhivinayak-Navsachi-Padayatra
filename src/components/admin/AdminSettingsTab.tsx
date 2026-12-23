import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { updateEventEdition, upsertEventSettings } from '../../services/adminService';
import type { EditionRegistrationStatus, EventEdition, EventSettings } from '../../types/database';

interface AdminSettingsTabProps {
  event: EventEdition;
  settings: EventSettings;
  canOpenRegistration?: boolean;
  onRefresh: () => Promise<void>;
}

export const AdminSettingsTab: React.FC<AdminSettingsTabProps> = ({
  event,
  settings,
  canOpenRegistration = true,
  onRefresh,
}) => {
  const { t } = useTranslation();
  const [evForm, setEvForm] = useState({
    title_mr: event.title_mr,
    title_en: event.title_en,
    tagline_mr: event.tagline_mr,
    tagline_en: event.tagline_en,
    date_confirmed: event.date_confirmed,
    event_date: event.event_date ? event.event_date.slice(0, 16) : '',
    registration_status: event.registration_status,
    is_published: event.is_published,
  });

  const [setForm, setSetForm] = useState({
    about_lead_mr: settings.about_lead_mr,
    about_lead_en: settings.about_lead_en,
    about_body_mr: settings.about_body_mr,
    about_body_en: settings.about_body_en,
    organizer_name_mr: settings.organizer_name_mr,
    organizer_name_en: settings.organizer_name_en,
    organizer_desc_mr: settings.organizer_desc_mr,
    organizer_desc_en: settings.organizer_desc_en,
    contact_location_mr: settings.contact_location_mr,
    contact_location_en: settings.contact_location_en,
    contact_address_mr: settings.contact_address_mr ?? '',
    contact_address_en: settings.contact_address_en ?? '',
    contact_phone: settings.contact_phone ?? '',
    contact_email: settings.contact_email ?? '',
    whatsapp_url: settings.whatsapp_url ?? '',
    registration_capacity: settings.registration_capacity ? String(settings.registration_capacity) : '',
    registration_notice_mr: settings.registration_notice_mr ?? '',
    registration_notice_en: settings.registration_notice_en ?? '',
    privacy_notice_mr: settings.privacy_notice_mr ?? '',
    privacy_notice_en: settings.privacy_notice_en ?? '',
    pass_footer_note_mr: settings.pass_footer_note_mr ?? '',
    pass_footer_note_en: settings.pass_footer_note_en ?? '',
    badge_enabled: settings.badge_enabled,
    coupon_enabled: settings.coupon_enabled,
  });

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    setEvForm({
      title_mr: event.title_mr,
      title_en: event.title_en,
      tagline_mr: event.tagline_mr,
      tagline_en: event.tagline_en,
      date_confirmed: event.date_confirmed,
      event_date: event.event_date ? event.event_date.slice(0, 16) : '',
      registration_status: event.registration_status,
      is_published: event.is_published,
    });
    setSetForm({
      about_lead_mr: settings.about_lead_mr,
      about_lead_en: settings.about_lead_en,
      about_body_mr: settings.about_body_mr,
      about_body_en: settings.about_body_en,
      organizer_name_mr: settings.organizer_name_mr,
      organizer_name_en: settings.organizer_name_en,
      organizer_desc_mr: settings.organizer_desc_mr,
      organizer_desc_en: settings.organizer_desc_en,
      contact_location_mr: settings.contact_location_mr,
      contact_location_en: settings.contact_location_en,
      contact_address_mr: settings.contact_address_mr ?? '',
      contact_address_en: settings.contact_address_en ?? '',
      contact_phone: settings.contact_phone ?? '',
      contact_email: settings.contact_email ?? '',
      whatsapp_url: settings.whatsapp_url ?? '',
      registration_capacity: settings.registration_capacity ? String(settings.registration_capacity) : '',
      registration_notice_mr: settings.registration_notice_mr ?? '',
      registration_notice_en: settings.registration_notice_en ?? '',
      privacy_notice_mr: settings.privacy_notice_mr ?? '',
      privacy_notice_en: settings.privacy_notice_en ?? '',
      pass_footer_note_mr: settings.pass_footer_note_mr ?? '',
      pass_footer_note_en: settings.pass_footer_note_en ?? '',
      badge_enabled: settings.badge_enabled,
      coupon_enabled: settings.coupon_enabled,
    });
  }, [event, settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setIsError(false);
    try {
      const isoDate =
        evForm.date_confirmed && evForm.event_date
          ? new Date(evForm.event_date).toISOString()
          : null;

      await upsertEventSettings(event.id, {
        about_lead_mr: setForm.about_lead_mr,
        about_lead_en: setForm.about_lead_en,
        about_body_mr: setForm.about_body_mr,
        about_body_en: setForm.about_body_en,
        organizer_name_mr: setForm.organizer_name_mr,
        organizer_name_en: setForm.organizer_name_en,
        organizer_desc_mr: setForm.organizer_desc_mr,
        organizer_desc_en: setForm.organizer_desc_en,
        contact_location_mr: setForm.contact_location_mr,
        contact_location_en: setForm.contact_location_en,
        contact_address_mr: setForm.contact_address_mr.trim() || null,
        contact_address_en: setForm.contact_address_en.trim() || null,
        contact_phone: setForm.contact_phone.trim() || null,
        contact_email: setForm.contact_email.trim() || null,
        whatsapp_url: setForm.whatsapp_url.trim() || null,
        registration_capacity: setForm.registration_capacity
          ? Number(setForm.registration_capacity)
          : null,
        registration_notice_mr: setForm.registration_notice_mr.trim() || null,
        registration_notice_en: setForm.registration_notice_en.trim() || null,
        privacy_notice_mr: setForm.privacy_notice_mr.trim() || null,
        privacy_notice_en: setForm.privacy_notice_en.trim() || null,
        pass_footer_note_mr: setForm.pass_footer_note_mr.trim() || null,
        pass_footer_note_en: setForm.pass_footer_note_en.trim() || null,
        badge_enabled: setForm.badge_enabled,
        coupon_enabled: setForm.coupon_enabled,
      });

      await updateEventEdition(event.id, {
        title_mr: evForm.title_mr,
        title_en: evForm.title_en,
        tagline_mr: evForm.tagline_mr,
        tagline_en: evForm.tagline_en,
        date_confirmed: Boolean(evForm.date_confirmed && isoDate),
        event_date: isoDate,
        registration_status: evForm.registration_status as EditionRegistrationStatus,
        is_published: evForm.is_published,
      });

      await onRefresh();
      setStatusMsg(t('admin.saveSuccess'));
    } catch (err) {
      setIsError(true);
      const raw = err instanceof Error ? err.message : '';
      if (raw.includes('READINESS_INCOMPLETE')) {
        setStatusMsg(t('admin.common.readinessTriggerError'));
      } else {
        setStatusMsg(raw || t('admin.saveError'));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#650E1B]">{t('admin.settings.title')}</h2>
          <p className="text-xs text-stone-500">{t('admin.settings.subtitle')}</p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 bg-[#650E1B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#440710] cursor-pointer"
        >
          <Save className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          <span>{saving ? t('admin.settings.saving') : t('admin.settings.saveBtn')}</span>
        </button>
      </div>

      {statusMsg && (
        <div
          role={isError ? 'alert' : 'status'}
          className={`border px-4 py-3 text-sm ${
            isError
              ? 'border-red-300 bg-red-50 text-red-900'
              : 'border-emerald-300 bg-emerald-50 text-emerald-900'
          }`}
        >
          {statusMsg}
        </div>
      )}

      {/* Event Core & Date */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <h3 className="font-bold text-stone-800 border-b pb-2">
          {t('admin.settings.sectionIdentity')}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{t('admin.settings.titleMr')}</label>
            <input
              type="text"
              value={evForm.title_mr}
              onChange={(e) => setEvForm({ ...evForm, title_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('admin.settings.titleEn')}</label>
            <input
              type="text"
              value={evForm.title_en}
              onChange={(e) => setEvForm({ ...evForm, title_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('admin.settings.taglineMr')}</label>
            <input
              type="text"
              value={evForm.tagline_mr}
              onChange={(e) => setEvForm({ ...evForm, tagline_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('admin.settings.taglineEn')}</label>
            <input
              type="text"
              value={evForm.tagline_en}
              onChange={(e) => setEvForm({ ...evForm, tagline_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('admin.settings.organizerMr')}</label>
            <input
              type="text"
              value={setForm.organizer_name_mr}
              onChange={(e) => setSetForm({ ...setForm, organizer_name_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('admin.settings.organizerEn')}</label>
            <input
              type="text"
              value={setForm.organizer_name_en}
              onChange={(e) => setSetForm({ ...setForm, organizer_name_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 items-end">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={evForm.date_confirmed}
              onChange={(e) => setEvForm({ ...evForm, date_confirmed: e.target.checked })}
            />
            <span>{t('admin.settings.dateConfirmed')}</span>
          </label>

          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.settings.confirmedDateTime')}
            </label>
            <input
              type="datetime-local"
              disabled={!evForm.date_confirmed}
              value={evForm.event_date}
              onChange={(e) => setEvForm({ ...evForm, event_date: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm disabled:bg-stone-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.settings.regStatusLabel')}
            </label>
            <select
              value={evForm.registration_status}
              onChange={(e) =>
                setEvForm({
                  ...evForm,
                  registration_status: e.target.value as EditionRegistrationStatus,
                })
              }
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm bg-white"
            >
              <option value="coming_soon">{t('admin.editions.regComingSoon')}</option>
              <option
                value="open"
                disabled={!canOpenRegistration && evForm.registration_status !== 'open'}
              >
                {t('admin.editions.regOpen')}
              </option>
              <option value="closed">{t('admin.editions.regClosed')}</option>
            </select>
          </div>
        </div>
        {!canOpenRegistration && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2">
            {t('admin.settings.readinessBlockedAlert')}
          </p>
        )}
      </section>

      {/* Contact Information */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <h3 className="font-bold text-stone-800 border-b pb-2">
          {t('admin.settings.sectionContact')}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.settings.contactLocationMr')}
            </label>
            <input
              type="text"
              value={setForm.contact_location_mr}
              onChange={(e) => setSetForm({ ...setForm, contact_location_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.settings.contactLocationEn')}
            </label>
            <input
              type="text"
              value={setForm.contact_location_en}
              onChange={(e) => setSetForm({ ...setForm, contact_location_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.settings.contactPhone')}
            </label>
            <input
              type="text"
              value={setForm.contact_phone}
              onChange={(e) => setSetForm({ ...setForm, contact_phone: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.settings.contactEmail')}
            </label>
            <input
              type="email"
              value={setForm.contact_email}
              onChange={(e) => setSetForm({ ...setForm, contact_email: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Office Address (Marathi)</label>
            <input
              type="text"
              value={setForm.contact_address_mr}
              onChange={(e) => setSetForm({ ...setForm, contact_address_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Office Address (English)</label>
            <input
              type="text"
              value={setForm.contact_address_en}
              onChange={(e) => setSetForm({ ...setForm, contact_address_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">WhatsApp Channel URL</label>
            <input
              type="url"
              value={setForm.whatsapp_url}
              onChange={(e) => setSetForm({ ...setForm, whatsapp_url: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Registration Capacity</label>
            <input
              type="number"
              min={1}
              value={setForm.registration_capacity}
              onChange={(e) => setSetForm({ ...setForm, registration_capacity: e.target.value })}
              placeholder="Unlimited if blank"
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
        </div>
      </section>

      {/* About, Privacy & Operational Flags */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <h3 className="font-bold text-stone-800 border-b pb-2">
          {t('admin.settings.sectionAbout')}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.settings.aboutMr')}
            </label>
            <textarea
              rows={3}
              value={setForm.about_lead_mr}
              onChange={(e) => setSetForm({ ...setForm, about_lead_mr: e.target.value })}
              className="w-full border border-stone-300 p-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.settings.aboutEn')}
            </label>
            <textarea
              rows={3}
              value={setForm.about_lead_en}
              onChange={(e) => setSetForm({ ...setForm, about_lead_en: e.target.value })}
              className="w-full border border-stone-300 p-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.settings.privacyNoticeMr')}
            </label>
            <textarea
              rows={3}
              value={setForm.privacy_notice_mr}
              onChange={(e) => setSetForm({ ...setForm, privacy_notice_mr: e.target.value })}
              className="w-full border border-stone-300 p-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {t('admin.settings.privacyNoticeEn')}
            </label>
            <textarea
              rows={3}
              value={setForm.privacy_notice_en}
              onChange={(e) => setSetForm({ ...setForm, privacy_notice_en: e.target.value })}
              className="w-full border border-stone-300 p-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Pass Footer Note (Marathi)</label>
            <input
              type="text"
              value={setForm.pass_footer_note_mr}
              onChange={(e) => setSetForm({ ...setForm, pass_footer_note_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Pass Footer Note (English)</label>
            <input
              type="text"
              value={setForm.pass_footer_note_en}
              onChange={(e) => setSetForm({ ...setForm, pass_footer_note_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2 text-sm font-medium">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={setForm.badge_enabled}
              onChange={(e) => setSetForm({ ...setForm, badge_enabled: e.target.checked })}
            />
            <span>{t('admin.settings.badgeTracking')}</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={setForm.coupon_enabled}
              onChange={(e) => setSetForm({ ...setForm, coupon_enabled: e.target.checked })}
            />
            <span>{t('admin.settings.couponTracking')}</span>
          </label>
        </div>
      </section>
    </form>
  );
};
