import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Phone, User, Shield, Award } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { isSectionVisible, resolveEventAssets } from '../config/assets';
import { SACRED_VIEWPORT, sanctumReveal } from '../lib/motion';
import { LotusMedallion, SacredDivider, TempleCornerOrnament } from './SacredMotifs';

export const OrganizersSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const shouldReduceMotion = useReducedMotion();
  const isMarathi = i18n.language !== 'en';
  const { settings, organizers } = bundle;

  if (!isSectionVisible(settings, 'organizers')) {
    return null;
  }

  const assets = resolveEventAssets(settings);
  const founderName =
    (isMarathi ? settings.founder_name_mr : settings.founder_name_en)?.trim() ||
    t('organizers.founderDefaultName');
  const founderRole =
    (isMarathi ? settings.founder_role_mr : settings.founder_role_en)?.trim() ||
    t('organizers.founderDefaultRole');
  const organizerName =
    (isMarathi ? settings.organizer_name_mr : settings.organizer_name_en)?.trim() ||
    t('organizers.foundationTitle');

  const showFounder = settings.founder_published !== false;

  return (
    <section id="organizers" className="relative border-b border-[#D4AF37]/30 bg-[#FFF5DF] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="text-center">
          <p className="chapter-kicker text-[#9E3E00]">{t('chapters.ch6')}</p>
          <h2 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl lg:text-[2.75rem]">
            {t('organizers.title')}
          </h2>
          <SacredDivider className="mx-auto my-5 w-40 text-[#D4AF37]" />
        </div>

        {/* Asymmetric Founder Arch Niche + Institution Manifesto */}
        <motion.div
          variants={shouldReduceMotion ? undefined : sanctumReveal}
          initial={shouldReduceMotion ? undefined : 'hidden'}
          whileInView={shouldReduceMotion ? undefined : 'visible'}
          viewport={SACRED_VIEWPORT}
          className="mt-10 grid items-stretch gap-8 lg:grid-cols-12"
        >
          {showFounder && (
            <div className="relative flex flex-col items-center justify-center border border-[#D4AF37]/55 bg-[#450609] p-8 text-center text-[#FFF5DF] lg:col-span-5">
              <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-8 w-8 text-[#D4AF37]/80" />
              <TempleCornerOrnament className="pointer-events-none absolute top-2 right-2 h-8 w-8 rotate-90 text-[#D4AF37]/80" />

              {/* Arched Portrait Frame */}
              <div className="sanctum-arch-frame relative h-52 w-40 overflow-hidden border-2 border-[#D4AF37]/80 bg-[#650E1B]">
                {assets.founderPortrait ? (
                  <img
                    src={assets.founderPortrait}
                    alt={founderName}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
                    <LotusMedallion className="h-12 w-12" />
                    <span className="mt-3 devanagari-safe text-[10px] leading-tight text-[#D4AF37]/85">
                      {t('organizers.founderPortraitPending')}
                    </span>
                  </div>
                )}
              </div>

              <span className="mt-6 inline-flex items-center gap-1.5 border border-[#D4AF37]/45 bg-[#650E1B] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
                <Award className="h-3.5 w-3.5 text-[#F58220]" aria-hidden="true" />
                <span>{founderRole}</span>
              </span>

              <h3 className="mt-3 font-display devanagari-safe text-2xl font-bold text-[#FFF5DF]">
                {founderName}
              </h3>
              <p className="mt-1 devanagari-safe text-sm font-medium text-[#D4AF37]">
                {organizerName}
              </p>
            </div>
          )}

          <div
            className={`border-t-2 border-[#450609] bg-[#FAF0D7]/60 p-7 sm:p-9 ${
              showFounder ? 'lg:col-span-7' : 'lg:col-span-12'
            }`}
          >
            <div className="flex items-start gap-4">
              {assets.foundationLogo ? (
                <img
                  src={assets.foundationLogo}
                  alt={organizerName}
                  className="h-14 w-14 shrink-0 border border-[#D4AF37]/50 bg-white object-contain p-1"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#D4AF37]/55 bg-[#450609] text-[#D4AF37]">
                  <Shield className="h-6 w-6" aria-hidden="true" />
                </div>
              )}
              <div>
                <h3 className="font-display devanagari-safe text-2xl font-bold text-[#450609]">
                  {organizerName}
                </h3>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9E3E00]">
                  {t('organizers.foundationSubtitle')}
                </p>
              </div>
            </div>

            <p className="mt-5 devanagari-safe text-base leading-relaxed text-[#160B07]/90">
              {t('organizers.foundationDescription')}
            </p>

            {/* Verified Committee List */}
            <div className="mt-7 border-t border-[#D4AF37]/35 pt-6">
              <h4 className="font-display devanagari-safe text-lg font-bold text-[#450609]">
                {t('organizers.committeeTitle')}
              </h4>

              {organizers.length > 0 ? (
                <div className="mt-4 divide-y divide-[#D4AF37]/30 border-y border-[#D4AF37]/30">
                  {organizers.map((member) => {
                    const name = isMarathi ? member.name_mr : member.name_en;
                    const role = isMarathi ? member.designation_mr : member.designation_en;
                    return (
                      <div key={member.id} className="flex items-center justify-between gap-4 py-3.5">
                        <div className="flex items-center gap-3 min-w-0">
                          {member.photo_url ? (
                            <img
                              src={member.photo_url}
                              alt={name}
                              loading="lazy"
                              className="h-11 w-11 shrink-0 rounded-full border border-[#D4AF37]/50 object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#450609]/10 text-[#450609]">
                              <User className="h-5 w-5" aria-hidden="true" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-display devanagari-safe text-base font-bold text-[#450609] truncate">
                              {name}
                            </p>
                            <p className="devanagari-safe text-xs font-semibold text-[#9E3E00]">
                              {role}
                            </p>
                          </div>
                        </div>
                        {member.contact_phone && (
                          <a
                            href={`tel:${member.contact_phone.replace(/[^+\d]/g, '')}`}
                            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#450609] hover:text-[#9E3E00]"
                          >
                            <Phone className="h-3 w-3" aria-hidden="true" />
                            <span>{member.contact_phone}</span>
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 border-l-2 border-[#D4AF37] bg-[#FFF5DF] p-4">
                  <p className="font-display devanagari-safe text-sm font-semibold text-[#450609]">
                    {t('organizers.committeePendingTitle')}
                  </p>
                  <p className="mt-1 devanagari-safe text-xs leading-relaxed text-[#160B07]/80">
                    {t('organizers.committeePendingDescription')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
