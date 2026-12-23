import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { Phone, Users, Building2 } from 'lucide-react';
import { SacredKalashCrest, TempleDivider } from './SacredMotifs';
import { usePublicEvent } from '../context/EventContext';
import type { SupportedLanguage } from '../types/padayatra';

export const OrganizersSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const shouldReduceMotion = useReducedMotion();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';

  const { settings, organizers } = bundle;
  const hasConfirmedMembers = settings.committee_confirmed && organizers.length > 0;

  const foundationTitle =
    (lang === 'mr' ? settings.organizer_name_mr : settings.organizer_name_en) ||
    t('organizers.foundationTitle');
  const foundationDescription =
    (lang === 'mr' ? settings.organizer_desc_mr : settings.organizer_desc_en) ||
    t('organizers.foundationDescription');

  return (
    <section
      id="organizers"
      className="temple-paper-surface py-16 sm:py-24 border-b border-[#C9A24D]/35"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <motion.div
          initial={shouldReduceMotion ? undefined : { opacity: 0, y: 16 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-12"
        >
          <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#B44B09] mb-2">
            {t('organizers.eyebrow')}
          </p>
          <h2 className="font-display devanagari-safe text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#650E1B] mb-4">
            {t('organizers.title')}
          </h2>
          <TempleDivider />
        </motion.div>

        <motion.div
          initial={shouldReduceMotion ? undefined : { opacity: 0, y: 18 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65 }}
          className="mx-auto max-w-4xl border border-[#C9A24D]/65 bg-[#FFF8ED] p-6 sm:p-10 mb-10 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#C9A24D]/60 bg-[#F6EBDA]">
              <SacredKalashCrest className="h-11 w-11" />
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 mb-2">
                <h3 className="font-display devanagari-safe text-2xl sm:text-3xl font-semibold text-[#650E1B]">
                  {foundationTitle}
                </h3>
                <span className="inline-flex items-center gap-1 border border-[#C9A24D]/50 bg-[#F6EBDA] px-2.5 py-0.5 text-xs font-medium text-[#5C463B]">
                  <Building2 className="h-3 w-3 text-[#E87524]" aria-hidden="true" />
                  {t('organizers.foundationSubtitle')}
                </span>
              </div>

              <p className="text-sm sm:text-base text-[#302018] leading-relaxed">
                {foundationDescription}
              </p>
            </div>
          </div>
        </motion.div>

        <div className="mx-auto max-w-5xl">
          <h3 className="font-display devanagari-safe text-center text-xl sm:text-2xl font-semibold text-[#650E1B] mb-6">
            {t('organizers.committeeTitle')}
          </h3>

          {hasConfirmedMembers ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...organizers]
                .sort((a, b) => a.display_order - b.display_order)
                .map((member) => (
                  <article
                    key={member.id}
                    className="border border-[#C9A24D]/55 bg-[#FFF8ED] p-5 flex flex-col items-center text-center"
                  >
                    <div className="mb-4 h-24 w-24 overflow-hidden rounded-full border border-[#C9A24D]/70 bg-[#F6EBDA] flex items-center justify-center">
                      {member.photo_url ? (
                        <img
                          src={member.photo_url}
                          alt={lang === 'mr' ? member.name_mr : member.name_en}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Users className="h-8 w-8 text-[#650E1B]/50" aria-hidden="true" />
                      )}
                    </div>

                    <h4 className="font-display devanagari-safe text-xl font-semibold text-[#650E1B] mb-1">
                      {lang === 'mr' ? member.name_mr : member.name_en}
                    </h4>
                    <p className="text-sm font-medium text-[#B44B09] mb-2">
                      {lang === 'mr' ? member.designation_mr : member.designation_en}
                    </p>
                    {member.contact_phone && (
                      <a
                        href={`tel:${member.contact_phone}`}
                        className="mt-auto inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#5C463B] hover:text-[#650E1B]"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{member.contact_phone}</span>
                      </a>
                    )}
                  </article>
                ))}
            </div>
          ) : (
            <div className="mx-auto max-w-3xl border border-dashed border-[#C9A24D]/75 bg-[#F6EBDA]/65 px-6 py-8 text-center">
              <Users className="mx-auto h-7 w-7 text-[#650E1B]/70 mb-3" aria-hidden="true" />
              <h4 className="font-display devanagari-safe text-lg sm:text-xl font-semibold text-[#650E1B] mb-2">
                {t('organizers.committeePendingTitle')}
              </h4>
              <p className="text-xs sm:text-sm text-[#5C463B] leading-relaxed max-w-xl mx-auto">
                {t('organizers.committeePendingDescription')}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
