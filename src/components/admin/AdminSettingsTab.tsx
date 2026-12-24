import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { updateEventEdition, upsertEventSettings } from '../../services/adminService';
import type {
  EditionRegistrationStatus,
  EventEdition,
  EventSettings,
} from '../../types/database';

interface AdminSettingsTabProps {
  event: EventEdition;
  settings: EventSettings;
  canOpenRegistration: boolean;
  onRefresh: () => Promise<void>;
}

function toKolkataDatetimeLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const istMs = d.getTime() + 330 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 16);
}

function fromKolkataDatetimeLocal(localValue: string): string | null {
  if (!localValue) return null;
  return `${localValue}:00+05:30`;
}

export const AdminSettingsTab: React.FC<AdminSettingsTabProps> = ({
  event,
  settings,
  canOpenRegistration,
  onRefresh,
}) => {
  const { t } = useTranslation();

  const [evForm, setEvForm] = useState({
    edition_number: event.edition_number ?? 21,
    timezone: event.timezone || 'Asia/Kolkata',
    title_mr: event.title_mr,
    title_en: event.title_en,
    tagline_mr: event.tagline_mr,
    tagline_en: event.tagline_en,
    promo_tagline_mr: event.promo_tagline_mr ?? "NAVI MUMBAI'S BIGGEST PADYATRA UTSAV",
    promo_tagline_en: event.promo_tagline_en ?? "NAVI MUMBAI'S BIGGEST PADYATRA UTSAV",
    date_confirmed: event.date_confirmed,
    event_date: toKolkataDatetimeLocal(event.event_date),
    registration_status: event.registration_status,
    is_published: event.is_published,
  });

  const [setForm, setSetForm] = useState({
    organizer_name_mr: settings.organizer_name_mr,
    organizer_name_en: settings.organizer_name_en,
    organizer_desc_mr: settings.organizer_desc_mr,
    organizer_desc_en: settings.organizer_desc_en,
    founder_name_mr: settings.founder_name_mr ?? 'श्री. आनंद कामत',
    founder_name_en: settings.founder_name_en ?? 'Shri Anand Kamat',
    founder_role_mr: settings.founder_role_mr ?? 'संस्थापक / अध्यक्ष',
    founder_role_en: settings.founder_role_en ?? 'Founder / President',
    founder_published: settings.founder_published ?? true,
    contact_phone: settings.contact_phone ?? '',
    secondary_contact_phone: settings.secondary_contact_phone ?? '',
    secondary_contact_published: settings.secondary_contact_published ?? false,
    whatsapp_confirmed: settings.whatsapp_confirmed ?? false,
    whatsapp_url: settings.whatsapp_url ?? '',
    contact_email: settings.contact_email ?? '',
    contact_location_mr: settings.contact_location_mr,
    contact_location_en: settings.contact_location_en,
    contact_address_mr: settings.contact_address_mr ?? '',
    contact_address_en: settings.contact_address_en ?? '',
    about_lead_mr: settings.about_lead_mr,
    about_lead_en: settings.about_lead_en,
    about_body_mr: settings.about_body_mr,
    about_body_en: settings.about_body_en,
    registration_notice_mr: settings.registration_notice_mr ?? '',
    registration_notice_en: settings.registration_notice_en ?? '',
    privacy_notice_mr: settings.privacy_notice_mr ?? '',
    privacy_notice_en: settings.privacy_notice_en ?? '',
    data_retention_days: settings.data_retention_days ?? 365,
    data_retention_note_mr: settings.data_retention_note_mr ?? '',
    data_retention_note_en: settings.data_retention_note_en ?? '',
    pass_footer_note_mr: settings.pass_footer_note_mr ?? '',
    pass_footer_note_en: settings.pass_footer_note_en ?? '',
    badge_enabled: settings.badge_enabled,
    coupon_enabled: settings.coupon_enabled,
  });

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setEvForm({
      edition_number: event.edition_number ?? 21,
      timezone: event.timezone || 'Asia/Kolkata',
      title_mr: event.title_mr,
      title_en: event.title_en,
      tagline_mr: event.tagline_mr,
      tagline_en: event.tagline_en,
      promo_tagline_mr: event.promo_tagline_mr ?? "NAVI MUMBAI'S BIGGEST PADYATRA UTSAV",
      promo_tagline_en: event.promo_tagline_en ?? "NAVI MUMBAI'S BIGGEST PADYATRA UTSAV",
      date_confirmed: event.date_confirmed,
      event_date: toKolkataDatetimeLocal(event.event_date),
      registration_status: event.registration_status,
      is_published: event.is_published,
    });
    setSetForm({
      organizer_name_mr: settings.organizer_name_mr,
      organizer_name_en: settings.organizer_name_en,
      organizer_desc_mr: settings.organizer_desc_mr,
      organizer_desc_en: settings.organizer_desc_en,
      founder_name_mr: settings.founder_name_mr ?? 'श्री. आनंद कामत',
      founder_name_en: settings.founder_name_en ?? 'Shri Anand Kamat',
      founder_role_mr: settings.founder_role_mr ?? 'संस्थापक / अध्यक्ष',
      founder_role_en: settings.founder_role_en ?? 'Founder / President',
      founder_published: settings.founder_published ?? true,
      contact_phone: settings.contact_phone ?? '',
      secondary_contact_phone: settings.secondary_contact_phone ?? '',
      secondary_contact_published: settings.secondary_contact_published ?? false,
      whatsapp_confirmed: settings.whatsapp_confirmed ?? false,
      whatsapp_url: settings.whatsapp_url ?? '',
      contact_email: settings.contact_email ?? '',
      contact_location_mr: settings.contact_location_mr,
      contact_location_en: settings.contact_location_en,
      contact_address_mr: settings.contact_address_mr ?? '',
      contact_address_en: settings.contact_address_en ?? '',
      about_lead_mr: settings.about_lead_mr,
      about_lead_en: settings.about_lead_en,
      about_body_mr: settings.about_body_mr,
      about_body_en: settings.about_body_en,
      registration_notice_mr: settings.registration_notice_mr ?? '',
      registration_notice_en: settings.registration_notice_en ?? '',
      privacy_notice_mr: settings.privacy_notice_mr ?? '',
      privacy_notice_en: settings.privacy_notice_en ?? '',
      data_retention_days: settings.data_retention_days ?? 365,
      data_retention_note_mr: settings.data_retention_note_mr ?? '',
      data_retention_note_en: settings.data_retention_note_en ?? '',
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
    try {
      await updateEventEdition(event.id, {
        edition_number: Number(evForm.edition_number) || 21,
        timezone: evForm.timezone.trim() || 'Asia/Kolkata',
        title_mr: evForm.title_mr.trim(),
        title_en: evForm.title_en.trim(),
        tagline_mr: evForm.tagline_mr.trim(),
        tagline_en: evForm.tagline_en.trim(),
        promo_tagline_mr: evForm.promo_tagline_mr.trim(),
        promo_tagline_en: evForm.promo_tagline_en.trim(),
        date_confirmed: evForm.date_confirmed,
        event_date: fromKolkataDatetimeLocal(evForm.event_date),
        registration_status: evForm.registration_status as EditionRegistrationStatus,
        is_published: evForm.is_published,
      });

      await upsertEventSettings(event.id, {
        organizer_name_mr: setForm.organizer_name_mr.trim(),
        organizer_name_en: setForm.organizer_name_en.trim(),
        organizer_desc_mr: setForm.organizer_desc_mr.trim(),
        organizer_desc_en: setForm.organizer_desc_en.trim(),
        founder_name_mr: setForm.founder_name_mr.trim(),
        founder_name_en: setForm.founder_name_en.trim(),
        founder_role_mr: setForm.founder_role_mr.trim(),
        founder_role_en: setForm.founder_role_en.trim(),
        founder_published: setForm.founder_published,
        contact_phone: setForm.contact_phone.trim() || null,
        secondary_contact_phone: setForm.secondary_contact_phone.trim() || null,
        secondary_contact_published: setForm.secondary_contact_published,
        whatsapp_confirmed: setForm.whatsapp_confirmed,
        whatsapp_url: setForm.whatsapp_url.trim() || null,
        contact_email: setForm.contact_email.trim() || null,
        contact_location_mr: setForm.contact_location_mr.trim(),
        contact_location_en: setForm.contact_location_en.trim(),
        contact_address_mr: setForm.contact_address_mr.trim() || null,
        contact_address_en: setForm.contact_address_en.trim() || null,
        about_lead_mr: setForm.about_lead_mr.trim(),
        about_lead_en: setForm.about_lead_en.trim(),
        about_body_mr: setForm.about_body_mr.trim(),
        about_body_en: setForm.about_body_en.trim(),
        registration_notice_mr: setForm.registration_notice_mr.trim() || null,
        registration_notice_en: setForm.registration_notice_en.trim() || null,
        privacy_notice_mr: setForm.privacy_notice_mr.trim() || null,
        privacy_notice_en: setForm.privacy_notice_en.trim() || null,
        data_retention_days: Math.min(3650, Math.max(30, Number(setForm.data_retention_days) || 365)),
        data_retention_note_mr: setForm.data_retention_note_mr.trim() || null,
        data_retention_note_en: setForm.data_retention_note_en.trim() || null,
        pass_footer_note_mr: setForm.pass_footer_note_mr.trim() || null,
        pass_footer_note_en: setForm.pass_footer_note_en.trim() || null,
        badge_enabled: setForm.badge_enabled,
        coupon_enabled: setForm.coupon_enabled,
      });

      await onRefresh();
      setStatusMsg({ type: 'ok', text: t('admin.saveSuccess') });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isReadinessErr = msg.toLowerCase().includes('readiness');
      setStatusMsg({
        type: 'err',
        text: isReadinessErr ? t('admin.common.readinessTriggerError') : msg || t('admin.saveError'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
      <div className="bg-white border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#650E1B]">{t('admin.settings.title')}</h2>
          <p className="text-xs text-stone-500">{t('admin.settings.subtitle')}</p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 bg-[#650E1B] px-5 py-2.5 text-sm font-semibold text-[#FFF8ED] hover:bg-[#440710] disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          <span>{saving ? t('admin.settings.saving') : t('admin.settings.saveBtn')}</span>
        </button>
      </div>

      {statusMsg && (
        <div
          role="alert"
          className={`p-3.5 text-sm flex items-center gap-2 border ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          {statusMsg.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* 1. Edition Identity, Date & Publish State */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <h3 className="font-semibold text-[#650E1B] border-b pb-2">
          {t('admin.settings.sectionIdentity')}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.editionNumber')}
            </label>
            <input
              type="number"
              min={1}
              value={evForm.edition_number}
              onChange={(e) =>
                setEvForm({ ...evForm, edition_number: Number(e.target.value) || 21 })
              }
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.timezone')}
            </label>
            <input
              type="text"
              value={evForm.timezone}
              onChange={(e) => setEvForm({ ...evForm, timezone: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.confirmedDateTime')} (IST)
            </label>
            <input
              type="datetime-local"
              value={evForm.event_date}
              onChange={(e) => setEvForm({ ...evForm, event_date: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={evForm.date_confirmed}
                onChange={(e) => setEvForm({ ...evForm, date_confirmed: e.target.checked })}
                className="h-4 w-4 accent-[#650E1B]"
              />
              <span>{t('admin.settings.dateConfirmed')}</span>
            </label>
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={evForm.is_published}
                onChange={(e) => setEvForm({ ...evForm, is_published: e.target.checked })}
                className="h-4 w-4 accent-[#650E1B]"
              />
              <span>{t('admin.editions.published')}</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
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
              <option value="open" disabled={!canOpenRegistration}>
                {t('admin.editions.regOpen')}
              </option>
              <option value="closed">{t('admin.editions.regClosed')}</option>
            </select>
            {!canOpenRegistration && (
              <p className="mt-1 text-xs text-amber-800">{t('admin.settings.readinessBlockedAlert')}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.titleMr')}
            </label>
            <input
              type="text"
              value={evForm.title_mr}
              onChange={(e) => setEvForm({ ...evForm, title_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.titleEn')}
            </label>
            <input
              type="text"
              value={evForm.title_en}
              onChange={(e) => setEvForm({ ...evForm, title_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.taglineMr')}
            </label>
            <input
              type="text"
              value={evForm.tagline_mr}
              onChange={(e) => setEvForm({ ...evForm, tagline_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.taglineEn')}
            </label>
            <input
              type="text"
              value={evForm.tagline_en}
              onChange={(e) => setEvForm({ ...evForm, tagline_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.promoTaglineMr')}
            </label>
            <input
              type="text"
              value={evForm.promo_tagline_mr}
              onChange={(e) => setEvForm({ ...evForm, promo_tagline_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.promoTaglineEn')}
            </label>
            <input
              type="text"
              value={evForm.promo_tagline_en}
              onChange={(e) => setEvForm({ ...evForm, promo_tagline_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
        </div>
      </section>

      {/* 2. Organizer, Founder & Contact Information */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <h3 className="font-semibold text-[#650E1B] border-b pb-2">
          {t('admin.settings.sectionContact')}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.organizerMr')}
            </label>
            <input
              type="text"
              value={setForm.organizer_name_mr}
              onChange={(e) => setSetForm({ ...setForm, organizer_name_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.organizerEn')}
            </label>
            <input
              type="text"
              value={setForm.organizer_name_en}
              onChange={(e) => setSetForm({ ...setForm, organizer_name_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.founderNameMr')}
            </label>
            <input
              type="text"
              value={setForm.founder_name_mr}
              onChange={(e) => setSetForm({ ...setForm, founder_name_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.founderNameEn')}
            </label>
            <input
              type="text"
              value={setForm.founder_name_en}
              onChange={(e) => setSetForm({ ...setForm, founder_name_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.founderRoleMr')}
            </label>
            <input
              type="text"
              value={setForm.founder_role_mr}
              onChange={(e) => setSetForm({ ...setForm, founder_role_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.founderRoleEn')}
            </label>
            <input
              type="text"
              value={setForm.founder_role_en}
              onChange={(e) => setSetForm({ ...setForm, founder_role_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={setForm.founder_published}
            onChange={(e) => setSetForm({ ...setForm, founder_published: e.target.checked })}
            className="h-4 w-4 accent-[#650E1B]"
          />
          <span>{t('admin.settings.founderPublished')}</span>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-stone-100">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.contactPhone')}
            </label>
            <input
              type="text"
              value={setForm.contact_phone}
              onChange={(e) => setSetForm({ ...setForm, contact_phone: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.secondaryPhone')}
            </label>
            <input
              type="text"
              value={setForm.secondary_contact_phone}
              onChange={(e) =>
                setSetForm({ ...setForm, secondary_contact_phone: e.target.value })
              }
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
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
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('footer.whatsappLabel')} (Optional override URL)
            </label>
            <input
              type="url"
              value={setForm.whatsapp_url}
              onChange={(e) => setSetForm({ ...setForm, whatsapp_url: e.target.value })}
              placeholder="https://wa.me/91..."
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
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
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.contactLocationEn')}
            </label>
            <input
              type="text"
              value={setForm.contact_location_en}
              onChange={(e) => setSetForm({ ...setForm, contact_location_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={setForm.secondary_contact_published}
              onChange={(e) =>
                setSetForm({ ...setForm, secondary_contact_published: e.target.checked })
              }
              className="h-4 w-4 accent-[#650E1B]"
            />
            <span>{t('admin.settings.secondaryPublished')}</span>
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={setForm.whatsapp_confirmed}
              onChange={(e) => setSetForm({ ...setForm, whatsapp_confirmed: e.target.checked })}
              className="h-4 w-4 accent-[#650E1B]"
            />
            <span>{t('admin.settings.whatsappConfirmed')}</span>
          </label>
        </div>
      </section>

      {/* 3. About, Privacy & Distribution Controls */}
      <section className="bg-white border border-stone-200 p-5 space-y-4">
        <h3 className="font-semibold text-[#650E1B] border-b pb-2">
          {t('admin.settings.sectionAbout')}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.aboutMr')}
            </label>
            <textarea
              rows={3}
              value={setForm.about_lead_mr}
              onChange={(e) => setSetForm({ ...setForm, about_lead_mr: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.aboutEn')}
            </label>
            <textarea
              rows={3}
              value={setForm.about_lead_en}
              onChange={(e) => setSetForm({ ...setForm, about_lead_en: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.privacyNoticeMr')}
            </label>
            <textarea
              rows={3}
              value={setForm.privacy_notice_mr}
              onChange={(e) => setSetForm({ ...setForm, privacy_notice_mr: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.privacyNoticeEn')}
            </label>
            <textarea
              rows={3}
              value={setForm.privacy_notice_en}
              onChange={(e) => setSetForm({ ...setForm, privacy_notice_en: e.target.value })}
              className="w-full border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.dataRetentionDays')}
            </label>
            <input
              type="number"
              min={30}
              max={3650}
              value={setForm.data_retention_days}
              onChange={(e) =>
                setSetForm({ ...setForm, data_retention_days: Number(e.target.value) || 365 })
              }
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.dataRetentionNoteMr')}
            </label>
            <input
              type="text"
              value={setForm.data_retention_note_mr}
              onChange={(e) => setSetForm({ ...setForm, data_retention_note_mr: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              {t('admin.settings.dataRetentionNoteEn')}
            </label>
            <input
              type="text"
              value={setForm.data_retention_note_en}
              onChange={(e) => setSetForm({ ...setForm, data_retention_note_en: e.target.value })}
              className="w-full min-h-[40px] border border-stone-300 px-3 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={setForm.badge_enabled}
              onChange={(e) => setSetForm({ ...setForm, badge_enabled: e.target.checked })}
              className="h-4 w-4 accent-[#650E1B]"
            />
            <span>{t('admin.settings.badgeTracking')}</span>
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={setForm.coupon_enabled}
              onChange={(e) => setSetForm({ ...setForm, coupon_enabled: e.target.checked })}
              className="h-4 w-4 accent-[#650E1B]"
            />
            <span>{t('admin.settings.couponTracking')}</span>
          </label>
        </div>
      </section>
    </form>
  );
};
