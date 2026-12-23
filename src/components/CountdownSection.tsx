import React, { useEffect, useState } from 'react';
import { CalendarCheck2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { SacredDivider } from './SacredMotifs';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  phase: 'upcoming' | 'event_day' | 'completed';
}

const EVENT_DAY_WINDOW_MS = 18 * 60 * 60 * 1000;

function computeTimeLeft(targetIso: string): TimeLeft {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (Number.isNaN(diff)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, phase: 'upcoming' };
  }
  if (diff <= -EVENT_DAY_WINDOW_MS) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, phase: 'completed' };
  }
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, phase: 'event_day' };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    phase: 'upcoming',
  };
}

export const CountdownSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const { event } = bundle;
  const isMarathi = i18n.language !== 'en';
  const targetDate = event.date_confirmed && event.event_date ? event.event_date : null;

  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
    targetDate
      ? computeTimeLeft(targetDate)
      : { days: 0, hours: 0, minutes: 0, seconds: 0, phase: 'upcoming' }
  );

  useEffect(() => {
    if (!targetDate) return;
    setTimeLeft(computeTimeLeft(targetDate));
    const timer = window.setInterval(() => {
      setTimeLeft(computeTimeLeft(targetDate));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [targetDate]);

  // Policy: Countdown renders publicly ONLY after event date is explicitly confirmed by admin.
  if (!event.date_confirmed || !targetDate) {
    return null;
  }

  const formattedConfirmedDate = new Intl.DateTimeFormat(isMarathi ? 'mr-IN' : 'en-IN', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: event.timezone || 'Asia/Kolkata',
  }).format(new Date(targetDate));

  const units = [
    { key: 'days', value: timeLeft.days, label: t('countdown.days') },
    { key: 'hours', value: timeLeft.hours, label: t('countdown.hours') },
    { key: 'minutes', value: timeLeft.minutes, label: t('countdown.minutes') },
    { key: 'seconds', value: timeLeft.seconds, label: t('countdown.seconds') },
  ];

  return (
    <section
      id="countdown"
      className="border-b border-[#D4AF37]/30 bg-[#450609] py-12 text-[#FFF5DF] sm:py-16"
    >
      <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <p className="inline-flex items-center gap-2 border border-[#D4AF37]/50 bg-[#650E1B] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
          <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('countdown.eyebrow')}</span>
        </p>

        <h2 className="mt-3 font-display devanagari-safe text-2xl font-bold text-[#FFF5DF] sm:text-3xl">
          {t('countdown.title')}
        </h2>

        <p className="mt-2 devanagari-safe text-sm text-[#D4AF37]">
          {t('countdown.confirmedDateLabel')}: {formattedConfirmedDate} ({t('countdown.timezoneLabel')})
        </p>

        <SacredDivider className="mx-auto my-5 w-32 text-[#D4AF37]" />

        {timeLeft.phase === 'completed' ? (
          <p className="mx-auto max-w-xl border border-[#D4AF37]/45 bg-[#650E1B]/70 px-6 py-4 font-display devanagari-safe text-lg font-semibold text-[#FFF5DF]">
            {t('countdown.completedMessage')}
          </p>
        ) : timeLeft.phase === 'event_day' ? (
          <p className="mx-auto max-w-xl border border-[#F58220]/70 bg-[#650E1B]/80 px-6 py-4 font-display devanagari-safe text-lg font-semibold text-[#FFF5DF]">
            {t('countdown.startedMessage')}
          </p>
        ) : (
          <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
            {units.map((u) => (
              <div
                key={u.key}
                className="border border-[#D4AF37]/50 bg-[#650E1B]/70 px-3 py-5 text-center"
              >
                <span className="block font-display text-3xl font-bold tabular-nums text-[#D4AF37] sm:text-4xl">
                  {String(u.value).padStart(2, '0')}
                </span>
                <span className="mt-1.5 block devanagari-safe text-xs font-medium text-[#FFF5DF]/85 sm:text-sm">
                  {u.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
