import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { TwentyOneEditionCrest } from './SacredMotifs';

const DOORWAY_SEEN_KEY = 'padayatra_doorway_seen';

/**
 * Brief (~1s) non-blocking sacred opening veil on initial visit.
 * Displays "॥ श्री गणेशाय नमः ॥" and the golden 21st Edition symbol,
 * respects reduced motion preferences, and never plays audio.
 */
export const OpeningDoorway: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();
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
    if (!visible) return;
    if (shouldReduceMotion) {
      setVisible(false);
      return;
    }

    try {
      window.sessionStorage.setItem(DOORWAY_SEEN_KEY, '1');
    } catch {
      // Ignore storage quota / private mode issues
    }

    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 1050);

    return () => window.clearTimeout(timer);
  }, [shouldReduceMotion, visible]);

  if (!visible) return null;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 0.42, delay: 0.62, ease: 'easeOut' }}
      onClick={() => setVisible(false)}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#450609] text-[#FFF5DF] px-6 text-center cursor-pointer"
      role="status"
      aria-live="polite"
      aria-label="॥ श्री गणेशाय नमः ॥"
    >
      <div
        className="pointer-events-none absolute inset-4 border border-[#D4AF37]/35"
        aria-hidden="true"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center gap-4"
      >
        <p className="font-display devanagari-safe text-xl sm:text-2xl font-semibold text-[#D4AF37] tracking-wide">
          ॥ श्री गणेशाय नमः ॥
        </p>
        <TwentyOneEditionCrest className="h-24 w-24 sm:h-28 sm:w-28" label="२१" />
        <p className="font-display devanagari-safe text-lg sm:text-xl text-[#FFF5DF] tracking-wide">
          श्री सिद्धिविनायक नवसाची पदयात्रा
        </p>
      </motion.div>
    </motion.div>
  );
};
