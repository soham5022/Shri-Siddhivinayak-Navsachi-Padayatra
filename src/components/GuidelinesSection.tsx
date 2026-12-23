import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, HeartPulse, ScrollText, Compass } from 'lucide-react';
import { TempleDivider } from './SacredMotifs';
import { usePublicEvent } from '../context/EventContext';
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
  const items = bundle.guidelines;

  return (
    <section
      id="guidelines"
      className="temple-paper-surface py-16 sm:py-20 border-b border-[#C9A24D]/35"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#E87524] mb-2">
            {t('guidelines.eyebrow')}
          </p>
          <h2 className="font-display devanagari-safe text-3xl sm:text-4xl font-semibold text-[#650E1B] mb-4">
            {t('guidelines.title')}
          </h2>
          <TempleDivider className="mb-4" />
          <p className="text-sm sm:text-base text-[#5C463B]">{t('guidelines.subtitle')}</p>
        </div>

        {items.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {items.map((item) => {
              const Icon = CATEGORY_ICONS[item.category] ?? ScrollText;
              return (
                <article
                  key={item.id}
                  className="border border-[#C9A24D]/60 bg-[#FFF8ED] p-6 flex items-start gap-4"
                >
                  <div className="h-10 w-10 shrink-0 flex items-center justify-center border border-[#C9A24D]/60 bg-[#F6EBDA] text-[#650E1B]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#E87524] mb-1">
                      {t(`guidelines.categories.${item.category}`)}
                    </span>
                    <h3 className="font-display devanagari-safe text-xl font-semibold text-[#650E1B] mb-1.5">
                      {lang === 'mr' ? item.title_mr : item.title_en}
                    </h3>
                    <p className="text-sm text-[#302018] leading-relaxed">
                      {lang === 'mr' ? item.body_mr : item.body_en}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mx-auto max-w-3xl border border-dashed border-[#C9A24D]/75 bg-[#F6EBDA]/65 px-6 py-8 text-center">
            <ScrollText className="mx-auto h-7 w-7 text-[#650E1B]/70 mb-3" aria-hidden="true" />
            <h3 className="font-display devanagari-safe text-lg sm:text-xl font-semibold text-[#650E1B] mb-2">
              {t('guidelines.pendingTitle')}
            </h3>
            <p className="text-xs sm:text-sm text-[#5C463B] max-w-xl mx-auto leading-relaxed">
              {t('guidelines.pendingDescription')}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
