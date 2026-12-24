import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, MapPin, Phone, Ticket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { resolveEventAssets } from '../config/assets';
import { SacredDivider, SacredOmCrest } from './SacredMotifs';

export const Footer: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const isMarathi = i18n.language !== 'en';
  const { settings } = bundle;
  const assets = resolveEventAssets(settings);

  const organizerTitle =
    (isMarathi ? settings.organizer_name_mr : settings.organizer_name_en)?.trim() ||
    t('footer.title');
  const primaryPhone = settings.contact_phone?.trim() || '+91 8433716465';
  const locationText =
    (isMarathi ? settings.contact_location_mr : settings.contact_location_en)?.trim() ||
    t('footer.locationValue');

  const quickLinks = [
    { href: '/#home', label: t('nav.home') },
    { href: '/#about', label: t('nav.about') },
    { href: '/#route', label: t('nav.route') },
    { href: '/#schedule', label: t('nav.schedule') },
    { href: '/#organizers', label: t('nav.organizers') },
    { href: '/#contact', label: t('nav.contact') },
  ];

  return (
    <footer className="relative border-t-2 border-[#D4AF37]/60 bg-[#450609] pt-14 pb-24 text-[#FFF5DF] md:pb-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Top Temple Invocation Banner */}
        <div className="border-b border-[#D4AF37]/25 pb-10 text-center">
          <p className="font-display devanagari-safe text-base font-bold tracking-[0.18em] text-[#D4AF37] sm:text-xl">
            श्रद्धा • भक्ती • सेवा • संकल्प
          </p>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-[#FFF5DF]/80">
            Faith • Devotion • Service • Commitment
          </p>
          <SacredDivider className="mx-auto my-4 w-44 text-[#D4AF37]" />
          <p className="font-display devanagari-safe text-xl font-bold text-[#F58220] sm:text-2xl">
            {t('footer.blessing')}
          </p>
        </div>

        <div className="grid gap-10 py-10 md:grid-cols-12">
          {/* Identity & Privacy Summary */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              {assets.foundationLogo ? (
                <img
                  src={assets.foundationLogo}
                  alt={organizerTitle}
                  className="h-11 w-11 border border-[#D4AF37]/50 object-contain"
                />
              ) : (
                <SacredOmCrest className="h-11 w-11 text-[#D4AF37]" />
              )}
              <div>
                <h3 className="font-display devanagari-safe text-lg font-bold text-[#FFF5DF]">
                  {organizerTitle}
                </h3>
                <p className="devanagari-safe text-xs text-[#D4AF37]">
                  {t('footer.eventSubTitle')}
                </p>
              </div>
            </div>
            <p className="mt-4 devanagari-safe text-sm leading-relaxed text-[#FFF5DF]/80">
              {t('footer.description')}
            </p>
            <p className="mt-4 border-l-2 border-[#D4AF37]/60 pl-3 devanagari-safe text-xs leading-relaxed text-[#FFF5DF]/75">
              {t('footer.privacySummary')}
            </p>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3">
            <h4 className="font-display devanagari-safe text-sm font-bold uppercase tracking-wider text-[#D4AF37]">
              {t('footer.navigationHeading')}
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="devanagari-safe text-[#FFF5DF]/85 transition-colors hover:text-[#D4AF37]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <Link
                  to="/gallery"
                  className="devanagari-safe text-[#FFF5DF]/85 transition-colors hover:text-[#D4AF37]"
                >
                  {t('nav.gallery')}
                </Link>
              </li>
              <li>
                <Link
                  to="/pass"
                  className="inline-flex items-center gap-1.5 text-[#D4AF37] hover:underline"
                >
                  <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('nav.pass')}</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  className="devanagari-safe text-[#FFF5DF]/80 transition-colors hover:text-[#D4AF37]"
                >
                  {t('footer.privacyLink')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Official Contact & Staff Link */}
          <div className="md:col-span-4">
            <h4 className="font-display devanagari-safe text-sm font-bold uppercase tracking-wider text-[#D4AF37]">
              {t('footer.contactHeading')}
            </h4>
            <div className="mt-4 space-y-3 text-sm text-[#FFF5DF]/85">
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#F58220]" aria-hidden="true" />
                <a
                  href={`tel:${primaryPhone.replace(/[^+\d]/g, '')}`}
                  className="font-medium hover:text-[#D4AF37]"
                >
                  {primaryPhone}
                </a>
              </p>
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F58220]" aria-hidden="true" />
                <span className="devanagari-safe">{locationText}</span>
              </p>
              {settings.contact_email && (
                <p className="text-xs text-[#FFF5DF]/80">{settings.contact_email}</p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#D4AF37]/20 pt-6 text-xs text-[#FFF5DF]/70 sm:flex-row">
          <p className="devanagari-safe">{t('footer.copyright')}</p>
          <Link
            to="/login"
            className="inline-flex min-h-[36px] items-center gap-1.5 text-[#D4AF37]/80 transition-colors hover:text-[#D4AF37]"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('common.staffLogin')}</span>
          </Link>
        </div>
      </div>
    </footer>
  );
};
