import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { resolveEventAssets } from '../config/assets';
import { SacredDivider, TempleCornerOrnament } from './SacredMotifs';

interface Pillar {
  title: string;
  description: string;
}

export const AboutSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const isMarathi = i18n.language !== 'en';
  const assets = resolveEventAssets(bundle.settings);
  const pillars = t('about.pillars', { returnObjects: true }) as Pillar[];

  const aboutLead = (
    isMarathi ? bundle.settings.about_lead_mr : bundle.settings.about_lead_en
  )?.trim();
  const aboutBody = (
    isMarathi ? bundle.settings.about_body_mr : bundle.settings.about_body_en
  )?.trim();

  return (
    <section id="about" className="relative bg-[#FAF0D7] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Artwork Column */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-5"
          >
            <div className="relative border border-[#D4AF37]/50 bg-[#450609] p-3">
              <TempleCornerOrnament className="pointer-events-none absolute top-1 left-1 z-10 h-7 w-7 text-[#D4AF37]" />
              <TempleCornerOrnament className="pointer-events-none absolute bottom-1 right-1 z-10 h-7 w-7 rotate-180 text-[#D4AF37]" />
              <img
                src={assets.aboutDevotion}
                alt={t('about.imageAlt')}
                loading="lazy"
                className="aspect-[4/5] w-full object-cover"
              />
              <p className="mt-2.5 px-2 pb-1 text-center devanagari-safe text-xs font-medium text-[#D4AF37]">
                {t('about.imageCaption')}
              </p>
            </div>
          </motion.div>

          {/* Sacred Narrative & Pillars */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-7"
          >
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9E3E00]">
              {t('about.eyebrow')}
            </p>
            <h2 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl">
              {t('about.title')}
            </h2>
            <SacredDivider className="my-5 w-32 text-[#D4AF37]" />

            <div className="space-y-4 devanagari-safe text-base leading-relaxed text-[#160B07]/90">
              <p>{aboutLead || t('about.leadParagraph')}</p>
              <p>{aboutBody || t('about.organizerParagraph')}</p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {Array.isArray(pillars) &&
                pillars.map((pillar) => (
                  <div
                    key={pillar.title}
                    className="border border-[#D4AF37]/40 bg-[#FFF5DF] p-4"
                  >
                    <h3 className="font-display devanagari-safe text-base font-bold text-[#450609]">
                      {pillar.title}
                    </h3>
                    <p className="mt-1.5 devanagari-safe text-xs leading-relaxed text-[#160B07]/80">
                      {pillar.description}
                    </p>
                  </div>
                ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
