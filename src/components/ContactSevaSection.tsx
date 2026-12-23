import React from 'react';
import { Phone, MessageCircle, HeartHandshake, MapPin, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { SacredDivider, TempleCornerOrnament } from './SacredMotifs';

const sanitizeTelHref = (raw: string): string => raw.replace(/[^+\d]/g, '');
const sanitizeWhatsappNumber = (raw: string): string => raw.replace(/\D/g, '');

export const ContactSevaSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const isMarathi = i18n.language !== 'en';
  const settings = bundle.settings;

  const primaryPhone = settings.contact_phone?.trim() || '+91 8433716465';
  const showSecondary =
    Boolean(settings.secondary_contact_published) && Boolean(settings.secondary_contact_phone?.trim());
  const secondaryPhone = settings.secondary_contact_phone?.trim() || '';

  const whatsappEnabled = Boolean(settings.whatsapp_confirmed);
  const whatsappHref =
    settings.whatsapp_url?.trim() ||
    (primaryPhone ? `https://wa.me/${sanitizeWhatsappNumber(primaryPhone)}` : '');

  const locationText = isMarathi
    ? settings.contact_location_mr || t('footer.locationValue')
    : settings.contact_location_en || t('footer.locationValue');

  return (
    <section id="contact" className="relative bg-[#FAF0D7] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9E3E00]">
            {t('contactSeva.eyebrow')}
          </p>
          <h2 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl">
            {t('contactSeva.title')}
          </h2>
          <SacredDivider className="mx-auto my-5 w-40 text-[#D4AF37]" />
          <p className="mx-auto max-w-2xl devanagari-safe text-sm text-[#160B07]/85 sm:text-base">
            {t('contactSeva.subtitle')}
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {/* Primary Official Contact Card */}
          <div className="relative border border-[#D4AF37]/50 bg-[#FFF5DF] p-6 sm:p-8">
            <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-8 w-8 text-[#D4AF37]/75" />
            <TempleCornerOrnament className="pointer-events-none absolute top-2 right-2 h-8 w-8 rotate-90 text-[#D4AF37]/75" />

            <p className="text-xs font-bold uppercase tracking-wider text-[#9E3E00]">
              {t('contactSeva.primaryContactLabel')}
            </p>
            <p className="mt-2 font-display devanagari-safe text-2xl font-bold text-[#450609] sm:text-3xl">
              {primaryPhone}
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm text-[#160B07]/80">
              <MapPin className="h-4 w-4 shrink-0 text-[#9E3E00]" aria-hidden="true" />
              <span className="devanagari-safe">{locationText}</span>
            </p>

            {showSecondary && (
              <p className="mt-3 text-sm font-medium text-[#450609]">
                <a
                  href={`tel:${sanitizeTelHref(secondaryPhone)}`}
                  className="underline decoration-[#D4AF37] underline-offset-4 hover:text-[#9E3E00]"
                >
                  {secondaryPhone}
                </a>
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={`tel:${sanitizeTelHref(primaryPhone)}`}
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#450609] px-5 py-2.5 text-sm font-semibold text-[#FFF5DF] transition-colors hover:bg-[#650E1B]"
              >
                <Phone className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                <span>{t('contactSeva.callNowBtn')}</span>
              </a>

              {whatsappEnabled && whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 border border-[#D4AF37] bg-[#F58220] px-5 py-2.5 text-sm font-bold text-[#160B07] transition-colors hover:bg-[#ff9438]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{t('contactSeva.whatsappBtn')}</span>
                </a>
              ) : (
                <span className="inline-flex min-h-[44px] items-center gap-2 border border-[#D4AF37]/40 bg-[#FAF0D7] px-4 py-2 text-xs text-[#650E1B]">
                  <MessageCircle className="h-4 w-4 text-[#9E3E00]" aria-hidden="true" />
                  <span className="devanagari-safe">{t('contactSeva.whatsappPendingNote')}</span>
                </span>
              )}
            </div>
          </div>

          {/* Seva & Free Participation Assurance */}
          <div className="relative border border-[#D4AF37]/50 bg-[#450609] p-6 text-[#FFF5DF] sm:p-8">
            <TempleCornerOrnament className="pointer-events-none absolute top-2 right-2 h-8 w-8 rotate-90 text-[#D4AF37]/75" />
            <TempleCornerOrnament className="pointer-events-none absolute bottom-2 right-2 h-8 w-8 rotate-180 text-[#D4AF37]/75" />

            <div className="inline-flex h-11 w-11 items-center justify-center border border-[#D4AF37]/60 bg-[#650E1B]">
              <HeartHandshake className="h-5 w-5 text-[#F58220]" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display devanagari-safe text-2xl font-bold text-[#FFF5DF]">
              {t('contactSeva.sevaTitle')}
            </h3>
            <p className="mt-3 devanagari-safe text-sm leading-relaxed text-[#FFF5DF]/85 sm:text-base">
              {t('contactSeva.sevaDescription')}
            </p>
            <div className="mt-6 flex items-start gap-2.5 border-t border-[#D4AF37]/25 pt-4 text-xs text-[#D4AF37]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="devanagari-safe">{t('registration.privacyNote')}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
