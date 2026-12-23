import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { SacredDivider } from './SacredMotifs';
import { usePublicEvent } from '../context/EventContext';
import { isSectionVisible } from '../config/assets';
import type { SupportedLanguage } from '../types/padayatra';

export const FaqsSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';
  const [openId, setOpenId] = useState<string | null>(null);

  if (!isSectionVisible(bundle.settings, 'faqs')) {
    return null;
  }

  const faqs = bundle.faqs;

  return (
    <section
      id="faqs"
      className="border-b border-[#D4AF37]/35 bg-[#FFF5DF] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-10">
        <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#9E3E00]">
            {t('faqs.eyebrow')}
          </p>
          <h2 className="font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl">
            {t('faqs.title')}
          </h2>
          <SacredDivider className="mx-auto my-4 w-36 text-[#D4AF37]" />
          <p className="devanagari-safe text-sm text-[#160B07]/85 sm:text-base">
            {t('faqs.subtitle')}
          </p>
        </div>

        {faqs.length > 0 ? (
          <div className="divide-y divide-[#D4AF37]/40 border border-[#D4AF37]/60 bg-[#FAF0D7]/40">
            {faqs.map((faq) => {
              const isOpen = openId === faq.id;
              const question = lang === 'mr' ? faq.question_mr : faq.question_en;
              const answer = lang === 'mr' ? faq.answer_mr : faq.answer_en;
              return (
                <div key={faq.id} className="bg-[#FFF5DF]/85">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${faq.id}`}
                    onClick={() => setOpenId(isOpen ? null : faq.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#FAF0D7] sm:px-7 sm:py-5"
                  >
                    <span className="font-display devanagari-safe text-lg font-bold text-[#450609]">
                      {question}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#F58220] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={`faq-panel-${faq.id}`}
                      className="border-t border-[#D4AF37]/25 px-5 pt-3.5 pb-5 devanagari-safe text-sm leading-relaxed text-[#160B07] sm:px-7 sm:text-base"
                    >
                      {answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mx-auto max-w-3xl border border-[#D4AF37]/50 bg-[#FAF0D7]/60 px-6 py-9 text-center">
            <HelpCircle className="mx-auto mb-3 h-7 w-7 text-[#9E3E00]" aria-hidden="true" />
            <h3 className="font-display devanagari-safe text-lg font-bold text-[#450609] sm:text-xl">
              {t('faqs.pendingTitle')}
            </h3>
            <p className="mx-auto mt-2 max-w-xl devanagari-safe text-xs leading-relaxed text-[#160B07]/80 sm:text-sm">
              {t('faqs.pendingDescription')}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
