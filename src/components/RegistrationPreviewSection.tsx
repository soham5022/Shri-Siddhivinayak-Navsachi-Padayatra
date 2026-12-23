import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, QrCode } from 'lucide-react';
import { SACRED_VIEWPORT, sanctumReveal } from '../lib/motion';
import { SacredDivider } from './SacredMotifs';
import { usePublicEvent } from '../context/EventContext';

interface RegistrationStep {
  number: string;
  title: string;
  description: string;
}

interface RegistrationPreviewSectionProps {
  onOpenRegistrationNotice: () => void;
}

export const RegistrationPreviewSection: React.FC<RegistrationPreviewSectionProps> = ({
  onOpenRegistrationNotice,
}) => {
  const { t } = useTranslation();
  const { bundle } = usePublicEvent();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const steps = t('registration.steps', { returnObjects: true }) as RegistrationStep[];
  const status = bundle.event.registration_status;

  const description =
    status === 'open'
      ? t('registration.openDescription')
      : status === 'closed'
        ? t('registration.closedDescription')
        : t('registration.description');

  const buttonLabel =
    status === 'open'
      ? t('registration.openButtonLabel')
      : status === 'closed'
        ? t('registration.closedButtonLabel')
        : t('registration.buttonLabel');

  const handleAction = () => {
    if (status === 'open') {
      navigate('/register');
    } else {
      onOpenRegistrationNotice();
    }
  };

  return (
    <section
      id="registration"
      className="border-b border-[#D4AF37]/35 bg-[#FAF0D7] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <motion.div
          variants={shouldReduceMotion ? undefined : sanctumReveal}
          initial={shouldReduceMotion ? undefined : 'hidden'}
          whileInView={shouldReduceMotion ? undefined : 'visible'}
          viewport={SACRED_VIEWPORT}
          className="mx-auto mb-14 max-w-3xl text-center"
        >
          <p className="chapter-kicker text-[#9E3E00]">{t('chapters.ch7')}</p>
          <h2 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl lg:text-[2.75rem]">
            {t('registration.title')}
          </h2>
          <SacredDivider className="mx-auto my-5 w-40 text-[#D4AF37]" />
          <p className="devanagari-safe text-base leading-relaxed text-[#160B07]/90 sm:text-lg">
            {description}
          </p>
        </motion.div>

        {/* Horizontal Editorial Pathway Strip (No repetitive bordered card grid) */}
        <div className="mb-12 grid grid-cols-1 gap-8 border-y border-[#D4AF37]/45 py-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[#D4AF37]/45">
          {Array.isArray(steps) &&
            steps.map((step, index) => (
              <motion.div
                key={step.number}
                variants={shouldReduceMotion ? undefined : sanctumReveal}
                initial={shouldReduceMotion ? undefined : 'hidden'}
                whileInView={shouldReduceMotion ? undefined : 'visible'}
                viewport={SACRED_VIEWPORT}
                transition={{ delay: index * 0.08 }}
                className="flex flex-col md:px-8 first:md:pl-0 last:md:pr-0"
              >
                <div className="mb-3 flex items-center gap-3">
                  <span className="font-display text-3xl font-bold text-[#9E3E00]">
                    {step.number}
                  </span>
                  <span className="h-px flex-1 bg-[#D4AF37]/50" aria-hidden="true" />
                </div>

                <h3 className="font-display devanagari-safe text-xl font-bold text-[#450609] sm:text-2xl">
                  {step.title}
                </h3>

                <p className="mt-2 devanagari-safe text-sm leading-relaxed text-[#160B07]/85">
                  {step.description}
                </p>
              </motion.div>
            ))}
        </div>

        <div className="flex flex-col items-center justify-center gap-4 text-center">
          <button
            type="button"
            onClick={handleAction}
            className={`group inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-3 border px-8 py-3.5 text-sm font-semibold transition-colors shadow-xs sm:text-base ${
              status === 'open'
                ? 'border-[#C95B10] bg-[#F58220] font-bold text-[#160B07] hover:bg-[#ff9438]'
                : 'border-[#D4AF37]/70 bg-[#450609] text-[#FFF5DF] hover:bg-[#650E1B]'
            }`}
          >
            <span>{buttonLabel}</span>
            <ArrowRight
              className={`h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 ${
                status === 'open' ? 'text-[#160B07]' : 'text-[#F58220]'
              }`}
              aria-hidden="true"
            />
          </button>

          {status !== 'coming_soon' && (
            <Link
              to="/pass"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#450609] underline underline-offset-4 transition-colors hover:text-[#9E3E00]"
            >
              <QrCode className="h-4 w-4" aria-hidden="true" />
              <span>{t('registration.recoverExistingLink')}</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
};
