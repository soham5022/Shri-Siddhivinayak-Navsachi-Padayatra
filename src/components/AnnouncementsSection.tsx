import React from 'react';
import { useTranslation } from 'react-i18next';
import { BellRing, AlertTriangle, Megaphone } from 'lucide-react';
import { usePublicEvent } from '../context/EventContext';
import type { SupportedLanguage } from '../types/padayatra';

export const AnnouncementsSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';

  const activeNotices = bundle.announcements.filter((a) => a.is_active);
  if (activeNotices.length === 0) {
    return null;
  }

  return (
    <section
      id="announcements"
      className="bg-[#F6EBDA] py-10 sm:py-12 border-b border-[#C9A24D]/45"
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-10">
        <div className="flex items-center gap-2.5 mb-5">
          <Megaphone className="h-5 w-5 text-[#E87524]" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-semibold tracking-widest uppercase text-[#E87524]">
              {t('announcements.eyebrow')}
            </p>
            <h2 className="font-display devanagari-safe text-2xl font-semibold text-[#650E1B]">
              {t('announcements.title')}
            </h2>
          </div>
        </div>

        <div className="space-y-3.5">
          {activeNotices.map((item) => {
            const isUrgent = item.priority === 'urgent';
            const isImportant = item.priority === 'important';
            return (
              <article
                key={item.id}
                className={`border px-5 py-4 bg-[#FFF8ED] ${
                  isUrgent
                    ? 'border-[#650E1B] border-l-4 border-l-[#650E1B]'
                    : isImportant
                    ? 'border-[#E87524]/70 border-l-4 border-l-[#E87524]'
                    : 'border-[#C9A24D]/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    {isUrgent ? (
                      <AlertTriangle className="h-4 w-4 text-[#650E1B]" aria-hidden="true" />
                    ) : (
                      <BellRing className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
                    )}
                    <h3 className="font-display devanagari-safe text-lg font-semibold text-[#650E1B]">
                      {lang === 'mr' ? item.title_mr : item.title_en}
                    </h3>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                      isUrgent
                        ? 'bg-[#650E1B] text-[#FFF8ED]'
                        : isImportant
                        ? 'bg-[#E87524]/15 text-[#C95B10] border border-[#E87524]/40'
                        : 'bg-[#F6EBDA] text-[#5C463B] border border-[#C9A24D]/40'
                    }`}
                  >
                    {t(`announcements.${item.priority}`)}
                  </span>
                </div>
                <p className="text-sm text-[#302018] leading-relaxed">
                  {lang === 'mr' ? item.message_mr : item.message_en}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
