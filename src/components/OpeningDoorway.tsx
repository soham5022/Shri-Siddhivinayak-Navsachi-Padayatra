import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { isSectionVisible } from '../config/assets';
import { SACRED_EASE } from '../lib/motion';
import { TwentyOneEditionCrest } from './SacredMotifs';

const DOORWAY_SEEN_KEY = 'padayatra_doorway_seen';

/**
 * Brief (~1s) non-blocking sacred opening veil on initial visit.
 * Displays "॥ श्री गणेशाय नमः ॥" and the golden 21st Edition crest,
 * respects reduced motion preferences, and never autoplays audio.
 */
export const OpeningDoorway: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const shouldReduceMotion = useReducedMotion();
  const lang = i18n.language === 'en' ? 'en' : 'mr';
  const doorwayEnabled = isSectionVisible(bundle.settings, 'doorway');

  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        return false;
      }
      return window.sessionStorage.getItem(DOORWAY_SEEN_KEY) !== '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!visible || !doorwayEnabled) {
      if (!doorwayEnabled && visible) setVisible(false);
      return;
    }
    if (shouldReduceMotion) {
      setVisible(false);
      return;
    }

    try {
      window.sessionStorage.setItem(DOORWAY_SEEN_KEY, '1');
    } catch {
      // Ignore private browsing quota limits
    }

    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 1050);

    return () => window.clearTimeout(timer);
  }, [doorwayEnabled, shouldReduceMotion, visible]);

  if (!visible || !doorwayEnabled) return null;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 0.42, delay: 0.62, ease: 'easeOut' }}
      onClick={() => setVisible(false)}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-[#450609] px-6 text-center text-[#FFF5DF]"
      role="status"
      aria-live="polite"
      aria-label={t('opening.mantra')}
    >
      <div
        className="pointer-events-none absolute inset-4 border border-[#D4AF37]/35"
        aria-hidden="true"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.48, ease: SACRED_EASE }}
        className="flex flex-col items-center gap-4"
      >
        <p className="font-display devanagari-safe text-xl font-semibold tracking-wide text-[#D4AF37] sm:text-2xl">
          {t('opening.mantra')}
        </p>
        <TwentyOneEditionCrest
          className="h-28 w-28 sm:h-32 sm:w-32"
          lang={lang}
        />
        <p className="font-display devanagari-safe text-lg tracking-wide text-[#FFF5DF] sm:text-xl">
          {t('common.eventTitle')}
        </p>
      </motion.div>
    </motion.div>
  );
};
