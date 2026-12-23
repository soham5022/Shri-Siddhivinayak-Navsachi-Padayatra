import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { Calendar, Clock, HeartHandshake, UserCheck, QrCode } from 'lucide-react';
import { TempleDivider } from './SacredMotifs';
import { eventConfig } from '../config/eventConfig';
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
  const shouldReduceMotion = useReducedMotion();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';
  const translatedItems = t('eventInfo.items', { returnObjects: true }) as EventDetailRow[];

  const items = Array.isArray(translatedItems)
    ? translatedItems.map((item) => {
        if (item.key === 'date' && eventConfig.eventDateConfirmed && eventConfig.confirmedDate) {
          return { ...item, value: eventConfig.confirmedDate[lang] };
        }
        return item;
      })
    : [];

  const activeAnnouncements = eventConfig.announcements.filter((a) => a.active);

  return (
    <section
      id="event-info"
      className="bg-[#FFF8ED] py-16 sm:py-24 border-b border-[#C9A24D]/35"
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-10">
        {/* Heading */}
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

        {/* Active Announcements Slot (renders only when official notices exist in eventConfig) */}
        {activeAnnouncements.length > 0 && (
          <div className="mb-8 space-y-3">
            {activeAnnouncements.map((notice) => (
              <div
                key={notice.id}
                className="border border-[#E87524]/60 bg-[#F6EBDA] px-5 py-4"
              >
                <h3 className="font-display devanagari-safe text-lg font-semibold text-[#650E1B]">
                  {notice.title[lang]}
                </h3>
                <p className="text-sm text-[#302018] mt-1">{notice.message[lang]}</p>
              </div>
            ))}
          </div>
        )}

        {/* Traditional Patrika / Ledger Layout */}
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

        {/* Future Schedule Slot (when scheduleConfirmed is true in eventConfig) */}
        {eventConfig.scheduleConfirmed && eventConfig.scheduleItems.length > 0 && (
          <div className="mt-8 border border-[#C9A24D]/55 bg-[#FFF8ED] p-6 sm:p-8">
            <dl className="divide-y divide-[#C9A24D]/30">
              {eventConfig.scheduleItems.map((slot) => (
                <div
                  key={slot.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6"
                >
                  <dt className="text-sm font-semibold text-[#E87524] sm:w-40 shrink-0">
                    {slot.timeLabel[lang]}
                  </dt>
                  <dd className="text-sm sm:text-base text-[#302018]">
                    <span className="font-semibold text-[#650E1B]">{slot.title[lang]}</span>
                    {slot.description && (
                      <p className="text-xs sm:text-sm text-[#5C463B] mt-0.5">
                        {slot.description[lang]}
                      </p>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <p className="mt-5 text-center text-xs sm:text-sm text-[#5C463B]">
          {t('eventInfo.honestyNote')}
        </p>
      </div>
    </section>
  );
};
