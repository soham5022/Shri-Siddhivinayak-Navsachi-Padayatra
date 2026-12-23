import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, HeartPulse, ScrollText, Compass } from 'lucide-react';
import { SacredDivider } from './SacredMotifs';
import { usePublicEvent } from '../context/EventContext';
import { isSectionVisible } from '../config/assets';
import type { GuidelineRecord } from '../types/database';
import type { SupportedLanguage } from '../types/padayatra';

const CATEGORY_ICONS: Record<GuidelineRecord['category'], React.FC<{ className?: string }>> = {
  general: ScrollText,
  health: HeartPulse,
  discipline: Compass,
  safety: ShieldCheck,
};

export const GuidelinesSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';

  if (!isSectionVisible(bundle.settings, 'guidelines')) {
    return null;
  }

  const items = bundle.guidelines;

  return (
    <section
      id="guidelines"
      className="border-b border-[#D4AF37]/35 bg-[#FAF0D7] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="chapter-kicker text-[#9E3E00]">{t('chapters.ch8')}</p>
          <p className="mt-2 text-xs font-bold uppercase tracking-widest text-[#9E3E00]">
            {t('guidelines.eyebrow')}
          </p>
          <h2 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl">
            {t('guidelines.title')}
          </h2>
          <SacredDivider className="mx-auto my-4 w-36 text-[#D4AF37]" />
          <p className="devanagari-safe text-sm text-[#160B07]/85 sm:text-base">
            {t('guidelines.subtitle')}
          </p>
        </div>

        {items.length > 0 ? (
          <div className="divide-y divide-[#D4AF37]/35 border-y border-[#D4AF37]/35 bg-[#FFF5DF]/80">
            {items.map((item) => {
              const Icon = CATEGORY_ICONS[item.category] ?? ScrollText;
              return (
                <article
                  key={item.id}
                  className="flex flex-col gap-3 px-6 py-6 sm:flex-row sm:items-start sm:gap-6"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#D4AF37]/60 bg-[#450609] text-[#D4AF37]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="mb-1 inline-block text-[11px] font-bold uppercase tracking-wider text-[#9E3E00]">
                      {t(`guidelines.categories.${item.category}`)}
                    </span>
                    <h3 className="font-display devanagari-safe text-xl font-bold text-[#450609]">
                      {lang === 'mr' ? item.title_mr : item.title_en}
                    </h3>
                    <p className="mt-1.5 devanagari-safe text-sm leading-relaxed text-[#160B07]/90">
                      {lang === 'mr' ? item.body_mr : item.body_en}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mx-auto max-w-3xl border border-[#D4AF37]/50 bg-[#FFF5DF] px-6 py-9 text-center">
            <ScrollText className="mx-auto mb-3 h-7 w-7 text-[#9E3E00]" aria-hidden="true" />
            <h3 className="font-display devanagari-safe text-lg font-bold text-[#450609] sm:text-xl">
              {t('guidelines.pendingTitle')}
            </h3>
            <p className="mx-auto mt-2 max-w-xl devanagari-safe text-xs leading-relaxed text-[#160B07]/80 sm:text-sm">
              {t('guidelines.pendingDescription')}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
