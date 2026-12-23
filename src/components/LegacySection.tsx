import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { isSectionVisible } from '../config/assets';
import { SACRED_VIEWPORT, crestReveal, sanctumReveal } from '../lib/motion';
import { SacredDivider, TwentyOneEditionCrest } from './SacredMotifs';

interface LegacyPillar {
  title: string;
  description: string;
}

const toDevanagariDigits = (val: number): string =>
  String(val).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)] ?? d);

export const LegacySection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const shouldReduceMotion = useReducedMotion();
  const lang = i18n.language === 'en' ? 'en' : 'mr';
  const isMarathi = lang === 'mr';

  if (!isSectionVisible(bundle.settings, 'legacy')) {
    return null;
  }

  const editionNumber = bundle.event.edition_number || 21;
  const numeral = isMarathi ? toDevanagariDigits(editionNumber) : String(editionNumber);
  const pillars = t('legacy.pillars', { returnObjects: true }) as LegacyPillar[];
  const showEmblem = isSectionVisible(bundle.settings, 'emblem');

  return (
    <section
      id="legacy"
      className="relative overflow-hidden border-b border-[#D4AF37]/35 bg-[#FFF5DF] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        {/* Chapter Header + Broadsheet Pull Split (Zero card boxes) */}
        <div className="grid grid-cols-1 items-center gap-8 border-b border-[#D4AF37]/40 pb-12 lg:grid-cols-12 lg:gap-12">
          {showEmblem && (
            <motion.div
              variants={shouldReduceMotion ? undefined : crestReveal}
              initial={shouldReduceMotion ? undefined : 'hidden'}
              whileInView={shouldReduceMotion ? undefined : 'visible'}
              viewport={SACRED_VIEWPORT}
              className="flex justify-center lg:col-span-4 lg:justify-start"
            >
              <TwentyOneEditionCrest
                className="h-36 w-36 sm:h-44 sm:w-44"
                label={numeral}
                subLabel={t('legacy.emblemSub')}
                lang={lang}
              />
            </motion.div>
          )}

          <motion.div
            variants={shouldReduceMotion ? undefined : sanctumReveal}
            initial={shouldReduceMotion ? undefined : 'hidden'}
            whileInView={shouldReduceMotion ? undefined : 'visible'}
            viewport={SACRED_VIEWPORT}
            className={`text-center lg:text-left ${showEmblem ? 'lg:col-span-8' : 'lg:col-span-12'}`}
          >
            <p className="chapter-kicker text-[#9E3E00]">{t('chapters.ch2')}</p>
            <h2 className="mt-2.5 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl lg:text-5xl">
              {t('legacy.title')}
            </h2>
            <SacredDivider className="my-5 w-36 text-[#D4AF37] lg:justify-start" />
            <p className="devanagari-safe text-base leading-relaxed text-[#160B07]/90 sm:text-lg">
              {t('legacy.lead')}
            </p>
          </motion.div>
        </div>

        {/* Open Editorial Manuscript Columns (Separated by antique gold hairlines, no repetitive boxes) */}
        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[#D4AF37]/40">
          {Array.isArray(pillars) &&
            pillars.map((pillar, idx) => (
              <motion.div
                key={pillar.title}
                variants={shouldReduceMotion ? undefined : sanctumReveal}
                initial={shouldReduceMotion ? undefined : 'hidden'}
                whileInView={shouldReduceMotion ? undefined : 'visible'}
                viewport={SACRED_VIEWPORT}
                className="md:px-8 first:md:pl-0 last:md:pr-0"
              >
                <span className="font-display text-3xl font-bold text-[#9E3E00]">
                  {isMarathi ? toDevanagariDigits(idx + 1) : `0${idx + 1}`}
                </span>
                <div className="my-3 h-px w-10 bg-[#D4AF37]" aria-hidden="true" />
                <h3 className="font-display devanagari-safe text-xl font-bold text-[#450609] sm:text-2xl">
                  {pillar.title}
                </h3>
                <p className="mt-2.5 devanagari-safe text-sm leading-relaxed text-[#160B07]/85 sm:text-base">
                  {pillar.description}
                </p>
              </motion.div>
            ))}
        </div>
      </div>
    </section>
  );
};
