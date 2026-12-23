import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { Calendar, Clock, HeartHandshake, UserCheck, QrCode, MapPin } from 'lucide-react';
import { TempleDivider } from './SacredMotifs';
import { usePublicEvent } from '../context/EventContext';
import type { SupportedLanguage } from '../types/padayatra';

interface EventDetailRow {
  key: 'date' | 'schedule' | 'fee' | 'type' | 'pass';
  label: string;
  value: string;
}

const ROW_ICONS: Record<EventDetailRow['key'], React.FC<{ className?: string }>> = {
  date: Calendar,
  schedule: Clock,
  fee: HeartHandshake,
  type: UserCheck,
  pass: QrCode,
};

export const EventInfoSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const shouldReduceMotion = useReducedMotion();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';
  const translatedItems = t('eventInfo.items', { returnObjects: true }) as EventDetailRow[];

  const { event, settings, scheduleItems } = bundle;
  const hasSchedule = settings.schedule_confirmed && scheduleItems.length > 0;

  const confirmedDateText =
    event.date_confirmed && event.event_date
      ? new Intl.DateTimeFormat(lang === 'mr' ? 'mr-IN' : 'en-IN', {
          dateStyle: 'full',
        }).format(new Date(event.event_date))
      : null;

  const items = Array.isArray(translatedItems)
    ? translatedItems.map((item) => {
        if (item.key === 'date' && confirmedDateText) {
          return { ...item, value: confirmedDateText };
        }
        if (item.key === 'schedule' && hasSchedule) {
          return { ...item, value: t('eventInfo.scheduleConfirmedText') };
        }
        return item;
      })
    : [];

  return (
    <section
      id="event-info"
      className="bg-[#FFF8ED] py-16 sm:py-24 border-b border-[#C9A24D]/35"
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-10">
        <motion.div
          initial={shouldReduceMotion ? undefined : { opacity: 0, y: 16 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-11 sm:mb-14"
        >
          <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#E87524] mb-2">
            {t('eventInfo.eyebrow')}
          </p>
          <h2 className="font-display devanagari-safe text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#650E1B] mb-4">
            {t('eventInfo.title')}
          </h2>
          <TempleDivider className="mb-4" />
          <p className="text-sm sm:text-base text-[#5C463B]">
            {t('eventInfo.subtitle')}
          </p>
        </motion.div>

        <motion.div
          initial={shouldReduceMotion ? undefined : { opacity: 0, y: 18 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65 }}
          className="relative border border-[#C9A24D]/65 bg-[#F6EBDA]/45"
        >
          <div className="pointer-events-none absolute inset-1.5 border border-[#C9A24D]/25" aria-hidden="true" />

          <dl className="relative divide-y divide-[#C9A24D]/35">
            {items.map((item) => {
              const Icon = ROW_ICONS[item.key] || Calendar;
              return (
                <div
                  key={item.key}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-6 px-5 py-5 sm:px-8 sm:py-6 hover:bg-[#F6EBDA]/70 transition-colors"
                >
                  <dt className="flex items-center gap-3.5 text-sm sm:text-base font-medium text-[#5C463B]">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-[#C9A24D]/55 bg-[#FFF8ED] text-[#650E1B]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span>{item.label}</span>
                  </dt>

                  <dd className="pl-12 sm:pl-0 font-display devanagari-safe text-lg sm:text-xl font-semibold text-[#650E1B]">
                    {item.value}
                  </dd>
                </div>
              );
            })}
          </dl>
        </motion.div>

        {/* Programme Schedule Module */}
        <div className="mt-8 border border-[#C9A24D]/55 bg-[#FFF8ED] p-6 sm:p-8">
          <h3 className="font-display devanagari-safe text-xl sm:text-2xl font-semibold text-[#650E1B] mb-4 flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-[#E87524]" aria-hidden="true" />
            <span>{t('eventInfo.scheduleTitle')}</span>
          </h3>

          {hasSchedule ? (
            <dl className="divide-y divide-[#C9A24D]/30">
              {scheduleItems.map((slot) => (
                <div
                  key={slot.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6"
                >
                  <dt className="text-sm font-semibold text-[#E87524] sm:w-44 shrink-0">
                    {lang === 'mr' ? slot.time_label_mr : slot.time_label_en}
                  </dt>
                  <dd className="text-sm sm:text-base text-[#302018] flex-1">
                    <span className="font-semibold text-[#650E1B]">
                      {lang === 'mr' ? slot.title_mr : slot.title_en}
                    </span>
                    {(slot.description_mr || slot.description_en) && (
                      <p className="text-xs sm:text-sm text-[#5C463B] mt-1">
                        {lang === 'mr' ? slot.description_mr : slot.description_en}
                      </p>
                    )}
                    {(slot.location_mr || slot.location_en) && (
                      <p className="inline-flex items-center gap-1 text-xs text-[#9E7C33] mt-1">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        <span>{lang === 'mr' ? slot.location_mr : slot.location_en}</span>
                      </p>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-[#5C463B]">{t('eventInfo.schedulePending')}</p>
          )}
        </div>

        {!event.date_confirmed && (
          <p className="mt-5 text-center text-xs sm:text-sm text-[#5C463B]">
            {t('eventInfo.honestyNote')}
          </p>
        )}
      </div>
    </section>
  );
};
