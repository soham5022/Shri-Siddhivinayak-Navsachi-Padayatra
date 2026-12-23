import type { Transition, Variants } from 'framer-motion';

/**
 * Reverent Signature Motion Primitives — "Temple Bell Decay Curve"
 * Smooth exponential deceleration with zero bounce, heavy particles, or scroll hijacking.
 */
export const SACRED_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SACRED_VIEWPORT = {
  once: true,
  amount: 0.16,
} as const;

export const sacredTransition = (duration = 0.72, delay = 0): Transition => ({
  duration,
  delay,
  ease: SACRED_EASE,
});

export const sanctumReveal: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: SACRED_EASE },
  },
};

export const crestReveal: Variants = {
  hidden: { opacity: 0, scale: 0.94 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.8, ease: SACRED_EASE },
  },
};

export const photographReveal: Variants = {
  hidden: { opacity: 0, scale: 1.03 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.9, ease: SACRED_EASE },
  },
};

export const photoFrameReveal = photographReveal;

export const hairlineDraw: Variants = {
  hidden: { scaleX: 0, opacity: 0 },
  visible: {
    scaleX: 1,
    opacity: 1,
    transition: { duration: 0.75, ease: SACRED_EASE },
  },
};

export const staggerChildren: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.08,
    },
  },
};
