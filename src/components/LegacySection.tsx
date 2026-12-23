import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { SacredDivider, TempleCornerOrnament, TwentyOneEditionCrest } from './SacredMotifs';

interface LegacyPillar {
  title: string;
  description: string;
}

const toDevanagariDigits = (val: number): string =>
  String(val).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)] ?? d);

export const LegacySection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const isMarathi = i18n.language !== 'en';
  const editionNumber = bundle.event.edition_number || 21;
  const numeral = isMarathi ? toDevanagariDigits(editionNumber) : String(editionNumber);
  const pillars = t('legacy.pillars', { returnObjects: true }) as LegacyPillar[];

  return (
    <section
      id="legacy"
      className="relative overflow-hidden border-y border-[#D4AF37]/30 bg-[#FFF5DF] py-16 sm:py-24"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 0%, rgba(212, 175, 55, 0.14), transparent 60%)',
        }}
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="relative border border-[#D4AF37]/45 bg-[#FAF0D7]/70 px-6 py-12 sm:px-12 sm:py-16">
          <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-9 w-9 text-[#D4AF37]/75" />
          <TempleCornerOrnament className="pointer-events-none absolute top-2 right-2 h-9 w-9 rotate-90 text-[#D4AF37]/75" />
          <TempleCornerOrnament className="pointer-events-none absolute bottom-2 right-2 h-9 w-9 rotate-180 text-[#D4AF37]/75" />
          <TempleCornerOrnament className="pointer-events-none absolute bottom-2 left-2 h-9 w-9 -rotate-90 text-[#D4AF37]/75" />

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.55 }}
            className="mx-auto max-w-3xl text-center"
          >
            <TwentyOneEditionCrest
              className="mx-auto mb-6 h-28 w-28 sm:h-36 sm:w-36"
              label={numeral}
              subLabel={t('legacy.emblemSub')}
            />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9E3E00]">
              {t('legacy.eyebrow')}
            </p>
            <h2 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl lg:text-5xl">
              {t('legacy.title')}
            </h2>
            <SacredDivider className="mx-auto my-5 w-40 text-[#D4AF37]" />
            <p className="devanagari-safe text-base leading-relaxed text-[#160B07]/85 sm:text-lg">
              {t('legacy.lead')}
            </p>
          </motion.div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {Array.isArray(pillars) &&
              pillars.map((pillar, idx) => (
                <div
                  key={pillar.title}
                  className="border border-[#D4AF37]/35 bg-[#FFF5DF] p-6 text-center transition-colors hover:border-[#F58220]/70"
                >
                  <span className="mx-auto mb-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#450609] text-xs font-bold text-[#D4AF37]">
                    {isMarathi ? toDevanagariDigits(idx + 1) : `0${idx + 1}`}
                  </span>
                  <h3 className="font-display devanagari-safe text-lg font-bold text-[#450609]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 devanagari-safe text-sm leading-relaxed text-[#160B07]/80">
                    {pillar.description}
                  </p>
                </div>
              ))}
          </div>
        </div>
      </div>
    </section>
  );
};
