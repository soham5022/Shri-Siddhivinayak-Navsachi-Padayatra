import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, QrCode } from 'lucide-react';
import { TempleDivider } from './SacredMotifs';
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
  const isPublicLiveOpen =
    bundle.event.registration_status === 'open' &&
    (bundle.event.registration_mode ?? 'CLOSED') === 'LIVE';
  const status = isPublicLiveOpen
    ? 'open'
    : bundle.event.registration_status === 'closed'
      ? 'closed'
      : 'coming_soon';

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
      className="bg-[#F6EBDA] py-16 sm:py-24 border-b border-[#C9A24D]/40"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <motion.div
          initial={shouldReduceMotion ? undefined : { opacity: 0, y: 16 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-12 sm:mb-16"
        >
          <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#B44B09] mb-2">
            {t('registration.eyebrow')}
          </p>
          <h2 className="font-display devanagari-safe text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#650E1B] mb-4">
            {t('registration.title')}
          </h2>
          <TempleDivider className="mb-5" />
          <p className="text-base sm:text-lg text-[#302018] leading-relaxed">
            {description}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 mb-12">
          {Array.isArray(steps) &&
            steps.map((step, index) => (
              <motion.div
                key={step.number}
                initial={shouldReduceMotion ? undefined : { opacity: 0, y: 18 }}
                whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: index * 0.08 }}
                className="relative border border-[#C9A24D]/55 bg-[#FFF8ED] p-6 sm:p-8 flex flex-col"
              >
                <div className="flex items-center gap-3 mb-4">
                  <span className="h-[2px] w-8 bg-[#E87524]" aria-hidden="true" />
                  <span className="h-px flex-1 bg-[#C9A24D]/45" aria-hidden="true" />
                </div>

                <h3 className="font-display devanagari-safe text-xl sm:text-2xl font-semibold text-[#650E1B] mb-2.5 flex items-baseline gap-2 flex-wrap">
                  <span className="text-2xl sm:text-[1.7rem] text-[#B44B09]">{step.number}</span>
                  <span className="text-[#C9A24D]" aria-hidden="true">—</span>
                  <span>{step.title}</span>
                </h3>

                <p className="text-sm text-[#5C463B] leading-relaxed">
                  {step.description}
                </p>
              </motion.div>
            ))}
        </div>

        <div className="flex flex-col items-center justify-center text-center gap-4">
          <button
            type="button"
            onClick={handleAction}
            className={`group inline-flex min-h-[50px] items-center justify-center gap-3 px-8 py-3.5 text-sm sm:text-base font-medium border transition-colors shadow-sm cursor-pointer ${
              status === 'open'
                ? 'bg-[#E87524] text-[#302018] border-[#C95B10] hover:bg-[#f08437] font-semibold'
                : 'bg-[#650E1B] text-[#FFF8ED] border-[#C9A24D]/70 hover:bg-[#440710]'
            }`}
          >
            <span>{buttonLabel}</span>
            <ArrowRight
              className={`h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 ${
                status === 'open' ? 'text-[#302018]' : 'text-[#E87524]'
              }`}
              aria-hidden="true"
            />
          </button>

          {status !== 'coming_soon' && (
            <Link
              to="/pass"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#650E1B] hover:text-[#B44B09] underline underline-offset-4 transition-colors"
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
