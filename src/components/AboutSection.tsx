import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { isSectionVisible, resolveEventAssets } from '../config/assets';
import { SACRED_VIEWPORT, photoFrameReveal, sanctumReveal } from '../lib/motion';
import { SacredDivider, TempleCornerOrnament } from './SacredMotifs';

interface Pillar {
  title: string;
  description: string;
}

export const AboutSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const shouldReduceMotion = useReducedMotion();
  const isMarathi = i18n.language !== 'en';

  if (!isSectionVisible(bundle.settings, 'about')) {
    return null;
  }

  const assets = resolveEventAssets(bundle.settings);
  const pillars = t('about.pillars', { returnObjects: true }) as Pillar[];

  const aboutLead = (
    isMarathi ? bundle.settings.about_lead_mr : bundle.settings.about_lead_en
  )?.trim();
  const aboutBody = (
    isMarathi ? bundle.settings.about_body_mr : bundle.settings.about_body_en
  )?.trim();

  const optionalAccents = [
    assets.poojaAarti ? { url: assets.poojaAarti, label: t('admin.appearance.slotPooja') } : null,
    assets.devoteesFlags
      ? { url: assets.devoteesFlags, label: t('admin.appearance.slotDevotees') }
      : null,
  ].filter(Boolean) as Array<{ url: string; label: string }>;

  return (
    <section id="about" className="relative border-b border-[#D4AF37]/30 bg-[#FAF0D7] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Editorial Artwork & Optional Organizer Photo Diptych */}
          <motion.div
            variants={shouldReduceMotion ? undefined : photoFrameReveal}
            initial={shouldReduceMotion ? undefined : 'hidden'}
            whileInView={shouldReduceMotion ? undefined : 'visible'}
            viewport={SACRED_VIEWPORT}
            className="lg:col-span-5"
          >
            <div className="relative border border-[#D4AF37]/60 bg-[#450609] p-3">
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

            {optionalAccents.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                {optionalAccents.map((slot) => (
                  <div key={slot.url} className="border border-[#D4AF37]/50 bg-[#FFF5DF] p-1.5">
                    <img
                      src={slot.url}
                      alt={slot.label}
                      loading="lazy"
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Narrative Chronicle & Hairline Rows (Varied editorial rhythm) */}
          <motion.div
            variants={shouldReduceMotion ? undefined : sanctumReveal}
            initial={shouldReduceMotion ? undefined : 'hidden'}
            whileInView={shouldReduceMotion ? undefined : 'visible'}
            viewport={SACRED_VIEWPORT}
            className="lg:col-span-7"
          >
            <p className="chapter-kicker text-[#9E3E00]">{t('about.eyebrow')}</p>
            <h2 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl">
              {t('about.title')}
            </h2>
            <SacredDivider className="my-5 w-32 text-[#D4AF37] justify-start" />

            <div className="space-y-4 devanagari-safe text-base leading-relaxed text-[#160B07]/90 sm:text-[1.06rem]">
              <p>{aboutLead || t('about.leadParagraph')}</p>
              <p>{aboutBody || t('about.organizerParagraph')}</p>
            </div>

            <div className="mt-8 divide-y divide-[#D4AF37]/35 border-y border-[#D4AF37]/35">
              {Array.isArray(pillars) &&
                pillars.map((pillar) => (
                  <div
                    key={pillar.title}
                    className="grid gap-1 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-4"
                  >
                    <h3 className="font-display devanagari-safe text-base font-bold text-[#450609] sm:col-span-4">
                      {pillar.title}
                    </h3>
                    <p className="devanagari-safe text-sm leading-relaxed text-[#160B07]/80 sm:col-span-8">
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
