import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Clock, Lock, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { RegistrationModal } from '../components/RegistrationModal';
import { SacredDivider } from '../components/SacredMotifs';
import { SeoHead } from '../components/SeoHead';
import { usePublicEvent } from '../context/EventContext';

export const PrivacyPolicyPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const isMarathi = i18n.language !== 'en';
  const [modalOpen, setModalOpen] = useState(false);

  const { settings } = bundle;
  const retentionDays = settings.data_retention_days ?? 365;
  const customPrivacyNotice =
    (isMarathi ? settings.privacy_notice_mr : settings.privacy_notice_en)?.trim() ||
    t('registration.privacyDefault');
  const customRetentionNote = (
    isMarathi ? settings.data_retention_note_mr : settings.data_retention_note_en
  )?.trim();

  const primaryPhone = settings.contact_phone?.trim() || '+91 8433716465';

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF5DF] text-[#160B07]">
      <SeoHead
        title={`${t('privacyPage.pageTitle')} — ${isMarathi ? bundle.event.title_mr : bundle.event.title_en}`}
        description={t('privacyPage.pageSubtitle')}
        canonicalPath="/privacy"
      />
      <Navbar onOpenRegistrationNotice={() => setModalOpen(true)} />

      <main className="temple-paper-surface flex-1 pt-24 pb-16 sm:pt-28 sm:pb-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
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
              {t('privacyPage.eyebrow')}
            </p>
            <h1 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl">
              {t('privacyPage.pageTitle')}
            </h1>
            <SacredDivider className="mx-auto my-5 w-40 text-[#D4AF37]" />
            <p className="mx-auto max-w-2xl devanagari-safe text-sm text-[#4D352B] sm:text-base">
              {t('privacyPage.pageSubtitle')}
            </p>
          </header>

          <div className="mt-10 space-y-6">
            {/* Official Organizer Privacy Commitment */}
            <section className="temple-ornamental-frame border border-[#D4AF37]/70 bg-[#FAF0D7] p-6 sm:p-8">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#650E1B]" aria-hidden="true" />
                <div>
                  <h2 className="font-display devanagari-safe text-xl font-bold text-[#450609]">
                    {t('privacyPage.collectionHeading')}
                  </h2>
                  <p className="mt-2 devanagari-safe text-sm leading-relaxed text-[#160B07]/90">
                    {customPrivacyNotice}
                  </p>
                </div>
              </div>
            </section>

            {/* Security & Non-Exposure Commitments */}
            <section className="border border-[#D4AF37]/50 bg-white/80 p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-2.5">
                <Lock className="h-5 w-5 shrink-0 text-[#B54D06]" aria-hidden="true" />
                <h2 className="font-display devanagari-safe text-xl font-bold text-[#450609]">
                  {t('privacyPage.safeguardsHeading')}
                </h2>
              </div>
              <ul className="space-y-2.5 devanagari-safe text-sm leading-relaxed text-[#4D352B] list-disc pl-5">
                <li>{t('privacyPage.safeguard1')}</li>
                <li>{t('privacyPage.safeguard2')}</li>
                <li>{t('privacyPage.safeguard3')}</li>
                <li>{t('privacyPage.safeguard4')}</li>
              </ul>
            </section>

            {/* Configurable Retention Policy */}
            <section className="border border-[#D4AF37]/50 bg-[#FAF0D7]/70 p-6 sm:p-8 space-y-3">
              <div className="flex items-center gap-2.5">
                <Clock className="h-5 w-5 shrink-0 text-[#650E1B]" aria-hidden="true" />
                <h2 className="font-display devanagari-safe text-xl font-bold text-[#450609]">
                  {t('privacyPage.retentionHeading')}
                </h2>
              </div>
              <p className="devanagari-safe text-sm leading-relaxed text-[#160B07]/90">
                {customRetentionNote ||
                  t('privacyPage.retentionDefaultBody', { days: retentionDays })}
              </p>
              <p className="devanagari-safe text-xs font-medium text-[#650E1B]">
                {t('privacyPage.contactGrievance', { phone: primaryPhone })}
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
      <RegistrationModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};
