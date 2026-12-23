import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { TempleDivider } from './SacredMotifs';
import { usePublicEvent } from '../context/EventContext';
import type { SupportedLanguage } from '../types/padayatra';

interface PillarItem {
  title: string;
  description: string;
}

export const AboutSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const shouldReduceMotion = useReducedMotion();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';
  const pillars = t('about.pillars', { returnObjects: true }) as PillarItem[];

  const leadParagraph =
    (lang === 'mr' ? bundle.settings.about_lead_mr : bundle.settings.about_lead_en) ||
    t('about.leadParagraph');
  const bodyParagraph =
    (lang === 'mr' ? bundle.settings.about_body_mr : bundle.settings.about_body_en) ||
    t('about.organizerParagraph');

  return (
    <section id="about" className="temple-paper-surface py-16 sm:py-24 border-b border-[#C9A24D]/35">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Editorial Copy Column */}
          <motion.div
            initial={shouldReduceMotion ? undefined : { opacity: 0, y: 18 }}
            whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="lg:col-span-7"
          >
            <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#B44B09] mb-2">
              {t('about.eyebrow')}
            </p>

            <h2 className="font-display devanagari-safe text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#650E1B] mb-5">
              {t('about.title')}
            </h2>

            <div className="mb-7 flex items-center gap-3" aria-hidden="true">
              <span className="h-[2px] w-12 bg-[#650E1B]" />
              <span className="h-px flex-1 max-w-[140px] bg-[#C9A24D]/60" />
            </div>

            <blockquote className="border-l-[3px] border-[#E87524] pl-5 sm:pl-6 mb-6">
              <p className="text-base sm:text-lg lg:text-[1.16rem] text-[#302018] leading-[1.85] font-medium">
                {leadParagraph}
              </p>
            </blockquote>

            <p className="text-sm sm:text-base text-[#5C463B] leading-[1.8] mb-10">
              {bodyParagraph}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-7 border-t border-[#C9A24D]/45">
              {Array.isArray(pillars) &&
                pillars.map((pillar, index) => (
                  <div key={index} className="flex flex-col">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="h-1.5 w-1.5 rotate-45 bg-[#E87524]" aria-hidden="true" />
                      <h3 className="font-display devanagari-safe text-lg font-semibold text-[#650E1B]">
                        {pillar.title}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-[#5C463B] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                ))}
            </div>
          </motion.div>

          {/* Editorial Devotional Artwork Column */}
          <motion.div
            initial={shouldReduceMotion ? undefined : { opacity: 0, y: 20 }}
            whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.1, ease: 'easeOut' }}
            className="lg:col-span-5"
          >
            <figure className="mx-auto max-w-md lg:max-w-none">
              <div className="relative border border-[#C9A24D]/65 bg-[#F6EBDA] p-2.5 sm:p-3.5 shadow-sm">
                <div className="border border-[#650E1B]/20 overflow-hidden bg-[#302018]">
                  <img
                    src="/images/about-devotion.jpg"
                    alt={t('about.imageAlt')}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[3/4] w-full object-cover transition-transform duration-700 hover:scale-[1.015]"
                  />
                </div>
              </div>
              <figcaption className="mt-3.5 flex flex-col items-center text-center gap-2">
                <TempleDivider />
                <span className="text-xs sm:text-sm italic text-[#5C463B]">
                  {t('about.imageCaption')}
                </span>
              </figcaption>
            </figure>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
