import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X, CalendarClock, Lock } from 'lucide-react';
import { SacredKalashCrest, TempleDivider } from './SacredMotifs';
import { usePublicEvent } from '../context/EventContext';
import type { SupportedLanguage } from '../types/padayatra';

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RegistrationModal: React.FC<RegistrationModalProps> = ({ isOpen, onClose }) => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const shouldReduceMotion = useReducedMotion();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';
  const eventYear = lang === 'mr' ? bundle.event.edition_label_mr : bundle.event.edition_label_en;
  const isClosed = bundle.event.registration_status === 'closed';

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const customNotice =
    lang === 'mr' ? bundle.settings.registration_notice_mr : bundle.settings.registration_notice_en;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="registration-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
            className="fixed inset-0 bg-[#1F0B0E]/75"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-lg border border-[#C9A24D]/70 bg-[#FFF8ED] p-6 sm:p-8 shadow-2xl"
          >
            <div className="pointer-events-none absolute inset-2 border border-[#C9A24D]/30" aria-hidden="true" />

            <button
              type="button"
              onClick={onClose}
              aria-label={t('common.closeModal')}
              className="absolute right-4 top-4 z-20 inline-flex h-10 w-10 items-center justify-center text-[#5C463B] hover:bg-[#F6EBDA] hover:text-[#650E1B] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative flex flex-col items-center text-center pt-2">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-[#C9A24D]/50 bg-[#F6EBDA]">
                <SacredKalashCrest className="h-10 w-10" />
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-[#B44B09] mb-2">
                {isClosed ? <Lock className="h-3.5 w-3.5" /> : <CalendarClock className="h-3.5 w-3.5" />}
                {t('hero.badge', { year: eventYear })}
              </span>

              <h3
                id="registration-modal-title"
                className="font-display devanagari-safe text-2xl sm:text-3xl font-semibold text-[#650E1B] mb-3"
              >
                {isClosed ? t('registration.closedTitle') : t('registration.modalTitle')}
              </h3>

              <TempleDivider className="mb-5" />

              <p className="text-sm sm:text-base text-[#302018] leading-relaxed mb-4">
                {customNotice || (isClosed ? t('registration.closedBody') : t('registration.modalBody'))}
              </p>

              <p className="w-full border border-[#C9A24D]/40 bg-[#F6EBDA]/80 px-4 py-3 text-xs sm:text-sm font-medium text-[#650E1B] mb-6">
                {t('registration.modalNote')}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {isClosed && (
                  <Link
                    to="/pass"
                    onClick={onClose}
                    className="min-h-[44px] inline-flex items-center px-6 py-2.5 bg-[#E87524] text-[#302018] text-sm font-semibold hover:bg-[#f08437] transition-colors"
                  >
                    {t('hero.passCta')}
                  </Link>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-7 py-2.5 bg-[#650E1B] text-[#FFF8ED] text-sm font-medium tracking-wide border border-[#C9A24D]/60 hover:bg-[#440710] transition-colors cursor-pointer"
                >
                  {t('common.closeModal')}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
