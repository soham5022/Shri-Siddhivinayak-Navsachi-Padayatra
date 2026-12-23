import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { TempleDivider } from './SacredMotifs';
import { usePublicEvent } from '../context/EventContext';
import type { SupportedLanguage } from '../types/padayatra';

export const FaqsSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';
  const [openId, setOpenId] = useState<string | null>(null);
  const faqs = bundle.faqs;

  return (
    <section
      id="faqs"
      className="bg-[#FFF8ED] py-16 sm:py-20 border-b border-[#C9A24D]/35"
    >
      <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-10">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#B44B09] mb-2">
            {t('faqs.eyebrow')}
          </p>
          <h2 className="font-display devanagari-safe text-3xl sm:text-4xl font-semibold text-[#650E1B] mb-4">
            {t('faqs.title')}
          </h2>
          <TempleDivider className="mb-4" />
          <p className="text-sm sm:text-base text-[#5C463B]">{t('faqs.subtitle')}</p>
        </div>

        {faqs.length > 0 ? (
          <div className="divide-y divide-[#C9A24D]/40 border border-[#C9A24D]/60 bg-[#F6EBDA]/35">
            {faqs.map((faq) => {
              const isOpen = openId === faq.id;
              const question = lang === 'mr' ? faq.question_mr : faq.question_en;
              const answer = lang === 'mr' ? faq.answer_mr : faq.answer_en;
              return (
                <div key={faq.id} className="bg-[#FFF8ED]/80">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${faq.id}`}
                    onClick={() => setOpenId(isOpen ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 sm:px-7 sm:py-5 text-left hover:bg-[#F6EBDA]/70 transition-colors cursor-pointer"
                  >
                    <span className="font-display devanagari-safe text-lg font-semibold text-[#650E1B]">
                      {question}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#E87524] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={`faq-panel-${faq.id}`}
                      className="px-5 pb-5 sm:px-7 text-sm sm:text-base text-[#302018] leading-relaxed border-t border-[#C9A24D]/25 pt-3.5"
                    >
                      {answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mx-auto max-w-3xl border border-dashed border-[#C9A24D]/75 bg-[#F6EBDA]/65 px-6 py-8 text-center">
            <HelpCircle className="mx-auto h-7 w-7 text-[#650E1B]/70 mb-3" aria-hidden="true" />
            <h3 className="font-display devanagari-safe text-lg sm:text-xl font-semibold text-[#650E1B] mb-2">
              {t('faqs.pendingTitle')}
            </h3>
            <p className="text-xs sm:text-sm text-[#5C463B] max-w-xl mx-auto leading-relaxed">
              {t('faqs.pendingDescription')}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
