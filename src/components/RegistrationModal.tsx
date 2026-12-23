import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, ShieldCheck, Ticket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { LotusMedallion, TempleCornerOrnament } from './SacredMotifs';

export interface RegistrationModalProps {
  isOpen?: boolean;
  open?: boolean;
  onClose: () => void;
}

export const RegistrationModal: React.FC<RegistrationModalProps> = ({
  isOpen,
  open,
  onClose,
}) => {
  const { t } = useTranslation();
  const { bundle } = usePublicEvent();
  const visible = Boolean(isOpen ?? open);
  const regStatus = bundle.event.registration_status;

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, onClose]);

  if (!visible) return null;

  const isClosed = regStatus === 'closed';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#160B07]/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="registration-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md border border-[#D4AF37]/60 bg-[#FFF5DF] p-6 text-center shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-7 w-7 text-[#D4AF37]" />
        <TempleCornerOrnament className="pointer-events-none absolute bottom-2 right-2 h-7 w-7 rotate-180 text-[#D4AF37]" />

        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.closeModal')}
          className="absolute top-3 right-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#450609] hover:text-[#9E3E00]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <LotusMedallion className="mx-auto h-14 w-14" />

        <h3
          id="registration-modal-title"
          className="mt-4 font-display devanagari-safe text-2xl font-bold text-[#450609]"
        >
          {isClosed ? t('registration.closedTitle') : t('registration.modalTitle')}
        </h3>

        <p className="mt-3 devanagari-safe text-sm leading-relaxed text-[#160B07]/85">
          {isClosed ? t('registration.closedBody') : t('registration.modalBody')}
        </p>

        <div className="mt-5 flex items-center justify-center gap-2 border border-[#D4AF37]/35 bg-[#FAF0D7] px-3 py-2 text-xs text-[#650E1B]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#9E3E00]" aria-hidden="true" />
          <span className="devanagari-safe">{t('registration.modalNote')}</span>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            to="/pass"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#D4AF37] bg-[#450609] px-5 py-2.5 text-sm font-semibold text-[#FFF5DF] hover:bg-[#650E1B]"
          >
            <Ticket className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
            <span>{t('hero.passCta')}</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center border border-[#D4AF37]/45 px-5 py-2 text-sm font-semibold text-[#450609] hover:border-[#F58220]"
          >
            {t('common.closeModal')}
          </button>
        </div>
      </div>
    </div>
  );
};
