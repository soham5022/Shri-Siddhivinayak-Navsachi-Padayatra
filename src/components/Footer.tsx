import React from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin, Mail, Phone } from 'lucide-react';
import { SacredKalashCrest, ToranBorder } from './SacredMotifs';
import { eventConfig } from '../config/eventConfig';
import type { SupportedLanguage } from '../types/padayatra';

const FOOTER_LINKS = [
  { key: 'nav.home', href: '#home' },
  { key: 'nav.about', href: '#about' },
  { key: 'nav.route', href: '#route' },
  { key: 'nav.schedule', href: '#event-info' },
  { key: 'nav.organizers', href: '#organizers' },
  { key: 'nav.contact', href: '#contact' },
] as const;

export const Footer: React.FC = () => {
  const { t, i18n } = useTranslation();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';
  const { contact } = eventConfig;

  return (
    <footer
      id="contact"
      className="relative bg-[#302018] text-[#FFF8ED] border-t-[3px] border-t-[#C9A24D]/75"
    >
      <div className="opacity-45">
        <ToranBorder />
      </div>

      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10 pt-12 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#C9A24D]/25">
          {/* Identity Column */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3 mb-4">
              <SacredKalashCrest className="h-11 w-11 shrink-0" />
              <div>
                <p className="text-xs font-semibold tracking-wider uppercase text-[#C9A24D]">
                  {t('footer.eyebrow')}
                </p>
                <h2 className="font-display devanagari-safe text-xl sm:text-2xl font-semibold text-[#FFF8ED]">
                  {t('footer.eventSubTitle')}
                </h2>
              </div>
            </div>

            <p className="text-sm font-medium text-[#E87524] mb-2">
              {t('footer.title')}
            </p>
            <p className="text-sm text-[#FFF8ED]/80 leading-relaxed max-w-md">
              {t('footer.description')}
            </p>
          </div>

          {/* Navigation Links Column */}
          <div className="md:col-span-3">
            <h3 className="font-display devanagari-safe text-lg font-semibold text-[#C9A24D] mb-4">
              {t('footer.navigationHeading')}
            </h3>
            <ul className="space-y-2.5">
              {FOOTER_LINKS.map((link) => (
                <li key={link.key}>
                  <a
                    href={link.href}
                    className="inline-flex min-h-[32px] items-center text-sm text-[#FFF8ED]/80 hover:text-[#E87524] transition-colors"
                  >
                    {t(link.key)}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Future Contact Information Area */}
          <div className="md:col-span-4">
            <h3 className="font-display devanagari-safe text-lg font-semibold text-[#C9A24D] mb-4">
              {t('footer.contactHeading')}
            </h3>
            <div className="space-y-3.5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-[#E87524] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#C9A24D]/90">{t('footer.locationLabel')}</p>
                  <p className="text-[#FFF8ED]/90">{contact.location[lang]}</p>
                </div>
              </div>

              {contact.phone ? (
                <div className="flex items-start gap-3">
                  <Phone className="h-4 w-4 text-[#E87524] shrink-0 mt-1" aria-hidden="true" />
                  <a
                    href={`tel:${contact.phone}`}
                    className="text-[#FFF8ED]/90 hover:text-[#E87524] transition-colors"
                  >
                    {contact.phone}
                  </a>
                </div>
              ) : null}

              {contact.email ? (
                <div className="flex items-start gap-3">
                  <Mail className="h-4 w-4 text-[#E87524] shrink-0 mt-1" aria-hidden="true" />
                  <a
                    href={`mailto:${contact.email}`}
                    className="text-[#FFF8ED]/90 hover:text-[#E87524] transition-colors"
                  >
                    {contact.email}
                  </a>
                </div>
              ) : null}

              {!contact.phone && !contact.email && (
                <div className="flex items-start gap-3 border border-[#C9A24D]/30 bg-[#3B281E] px-4 py-3">
                  <Phone className="h-4 w-4 text-[#C9A24D] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-[#C9A24D]">{t('footer.contactPendingLabel')}</p>
                    <p className="text-sm font-medium text-[#FFF8ED]/90">
                      {t('footer.contactPendingValue')}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Sacred Invocation */}
        <div className="pt-8 flex flex-col items-center text-center gap-4">
          <div className="space-y-1">
            <p className="font-display devanagari-safe text-2xl sm:text-3xl font-semibold text-[#C9A24D]">
              {t('footer.blessing')}
            </p>
            <p className="text-xs tracking-widest uppercase text-[#E87524]">
              {t('footer.subBlessing')}
            </p>
          </div>

          <p className="text-xs text-[#FFF8ED]/65">
            {t('footer.copyright')}
          </p>
        </div>
      </div>
    </footer>
  );
};
