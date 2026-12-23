import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';

/**
 * Mobile-only sticky registration bar shown exclusively when registrations are open.
 */
export const MobileStickyCta: React.FC = () => {
  const { t } = useTranslation();
  const { bundle } = usePublicEvent();

  if (bundle.event.registration_status !== 'open') {
    return null;
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#D4AF37]/45 bg-[#450609]/95 px-4 py-2.5 backdrop-blur-sm md:hidden">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-display devanagari-safe text-xs font-semibold text-[#D4AF37]">
            {t('common.eventTitle')}
          </p>
          <p className="truncate text-[11px] text-[#FFF5DF]/80">
            {t('hero.editionBadge')} • {t('registration.privacyNote')}
          </p>
        </div>
        <Link
          to="/register"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-sm bg-[#F58220] px-4 py-2 text-xs font-bold text-[#160B07] transition-colors hover:bg-[#ff9438] focus-visible:outline-2 focus-visible:outline-[#FFF5DF]"
        >
          <span>{t('hero.stickyRegisterCta')}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
};
