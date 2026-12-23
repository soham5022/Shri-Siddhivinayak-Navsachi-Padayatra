import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { TempleDivider } from './SacredMotifs';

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
  const shouldReduceMotion = useReducedMotion();
  const steps = t('registration.steps', { returnObjects: true }) as RegistrationStep[];

  return (
    <section
      id="registration"
      className="bg-[#F6EBDA] py-16 sm:py-24 border-b border-[#C9A24D]/40"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        {/* Heading Block */}
        <motion.div
          initial={shouldReduceMotion ? undefined : { opacity: 0, y: 16 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-12 sm:mb-16"
        >
          <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#E87524] mb-2">
            {t('registration.eyebrow')}
          </p>
          <h2 className="font-display devanagari-safe text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#650E1B] mb-4">
            {t('registration.title')}
          </h2>
          <TempleDivider className="mb-5" />
          <p className="text-base sm:text-lg text-[#302018] leading-relaxed">
            {t('registration.description')}
          </p>
        </motion.div>

        {/* Three-Step Future Journey */}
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
                  <span className="text-2xl sm:text-[1.7rem] text-[#E87524]">{step.number}</span>
                  <span className="text-[#C9A24D]" aria-hidden="true">—</span>
                  <span>{step.title}</span>
                </h3>

                <p className="text-sm text-[#5C463B] leading-relaxed">
                  {step.description}
                </p>
              </motion.div>
            ))}
        </div>

        {/* Action Button */}
        <div className="flex flex-col items-center justify-center text-center">
          <button
            type="button"
            onClick={onOpenRegistrationNotice}
            className="group inline-flex min-h-[50px] items-center justify-center gap-3 bg-[#650E1B] px-8 py-3.5 text-sm sm:text-base font-medium text-[#FFF8ED] border border-[#C9A24D]/70 hover:bg-[#440710] transition-colors shadow-sm cursor-pointer"
          >
            <span>{t('registration.buttonLabel')}</span>
            <ArrowRight
              className="h-4 w-4 text-[#E87524] transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </section>
  );
};
