import React from 'react';
import { Phone, User, Shield, Award } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { resolveEventAssets } from '../config/assets';
import { LotusMedallion, SacredDivider, TempleCornerOrnament } from './SacredMotifs';

export const OrganizersSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const isMarathi = i18n.language !== 'en';
  const { settings, organizers } = bundle;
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
    <section id="organizers" className="relative bg-[#FFF5DF] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9E3E00]">
            {t('organizers.eyebrow')}
          </p>
          <h2 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl">
            {t('organizers.title')}
          </h2>
          <SacredDivider className="mx-auto my-5 w-40 text-[#D4AF37]" />
        </div>

        {/* Founder & Apna Foundation Leadership Lockup */}
        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          {showFounder && (
            <div className="relative border border-[#D4AF37]/50 bg-[#450609] p-6 text-[#FFF5DF] sm:p-8 lg:col-span-5">
              <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-8 w-8 text-[#D4AF37]/80" />
              <TempleCornerOrnament className="pointer-events-none absolute top-2 right-2 h-8 w-8 rotate-90 text-[#D4AF37]/80" />

              <div className="flex flex-col items-center text-center">
                {/* Official Founder Portrait Slot (Preserves 202x233 proportions without distortion or AI face modification) */}
                <div className="relative w-[202px] max-w-full aspect-[202/233] overflow-hidden border-2 border-[#D4AF37]/80 bg-[#650E1B] shadow-md">
                  {assets.founderPortrait ? (
                    <img
                      src={assets.founderPortrait}
                      alt={founderName}
                      width={202}
                      height={233}
                      loading="lazy"
                      className="h-full w-full object-contain object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center">
                      <LotusMedallion className="h-12 w-12" />
                      <span className="mt-2 devanagari-safe text-[10px] leading-tight text-[#D4AF37]/80">
                        {t('organizers.founderPortraitPending')}
                      </span>
                    </div>
                  )}
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 border border-[#D4AF37]/45 bg-[#650E1B] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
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
            </div>
          )}

          {/* Organizer Institution Card */}
          <div
            className={`relative border border-[#D4AF37]/45 bg-[#FAF0D7]/75 p-6 sm:p-8 ${
              showFounder ? 'lg:col-span-7' : 'lg:col-span-12'
            }`}
          >
            <TempleCornerOrnament className="pointer-events-none absolute top-2 right-2 h-8 w-8 rotate-90 text-[#D4AF37]/75" />
            <div className="flex items-start gap-4">
              {assets.foundationLogo ? (
                <img
                  src={assets.foundationLogo}
                  alt={organizerName}
                  className="h-14 w-14 shrink-0 border border-[#D4AF37]/50 object-contain"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#D4AF37]/50 bg-[#450609] text-[#D4AF37]">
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

            <p className="mt-5 devanagari-safe text-base leading-relaxed text-[#160B07]/85">
              {t('organizers.foundationDescription')}
            </p>

            {/* Verified Committee List (Only rendered if admin adds confirmed committee members) */}
            <div className="mt-7 border-t border-[#D4AF37]/30 pt-6">
              <h4 className="font-display devanagari-safe text-lg font-bold text-[#450609]">
                {t('organizers.committeeTitle')}
              </h4>

              {organizers.length > 0 ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {organizers.map((member) => {
                    const name = isMarathi ? member.name_mr : member.name_en;
                    const role = isMarathi ? member.designation_mr : member.designation_en;
                    return (
                      <div
                        key={member.id}
                        className="flex items-start gap-3 border border-[#D4AF37]/35 bg-[#FFF5DF] p-3.5"
                      >
                        {member.photo_url ? (
                          <img
                            src={member.photo_url}
                            alt={name}
                            loading="lazy"
                            className="h-12 w-12 shrink-0 border border-[#D4AF37]/40 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#450609]/10 text-[#450609]">
                            <User className="h-5 w-5" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-display devanagari-safe text-sm font-bold text-[#450609]">
                            {name}
                          </p>
                          <p className="devanagari-safe text-xs font-semibold text-[#9E3E00]">
                            {role}
                          </p>
                          {member.contact_phone && (
                            <p className="mt-1 flex items-center gap-1 text-xs text-[#450609]">
                              <Phone className="h-3 w-3" aria-hidden="true" />
                              <span>{member.contact_phone}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 border border-dashed border-[#D4AF37]/50 bg-[#FFF5DF]/80 p-4">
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
        </div>
      </div>
    </section>
  );
};
