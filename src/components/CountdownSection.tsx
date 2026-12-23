import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarCheck2 } from 'lucide-react';
import { usePublicEvent } from '../context/EventContext';
import type { SupportedLanguage } from '../types/padayatra';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function computeTimeLeft(targetIso: string): TimeLeft {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, expired: false };
}

export const CountdownSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';
  const { date_confirmed, event_date } = bundle.event;

  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
    date_confirmed && event_date
      ? computeTimeLeft(event_date)
      : { days: 0, hours: 0, minutes: 0, seconds: 0, expired: false }
  );

  useEffect(() => {
    if (!date_confirmed || !event_date) return;
    setTimeLeft(computeTimeLeft(event_date));
    const timer = window.setInterval(() => {
      setTimeLeft(computeTimeLeft(event_date));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [date_confirmed, event_date]);

  // Strict Missing Information Policy: never render countdown unless date is officially confirmed.
  if (!date_confirmed || !event_date) {
    return null;
  }

  const formattedDate = new Intl.DateTimeFormat(lang === 'mr' ? 'mr-IN' : 'en-IN', {
    dateStyle: 'full',
  }).format(new Date(event_date));

  const formatNumber = (n: number) => String(n).padStart(2, '0');

  return (
    <section
      aria-label={t('countdown.title')}
      className="bg-[#440710] text-[#FFF8ED] py-8 sm:py-10 border-b border-[#C9A24D]/45"
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-8 text-center">
        <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest uppercase text-[#C9A24D] mb-2">
          <CalendarCheck2 className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          <span>{t('countdown.eyebrow')}</span>
        </div>

        <p className="font-display devanagari-safe text-xl sm:text-2xl font-semibold text-[#FFF8ED] mb-1">
          {formattedDate}
        </p>
        <p className="text-xs sm:text-sm text-[#FFF8ED]/75 mb-6">{t('countdown.title')}</p>

        {timeLeft.expired ? (
          <div className="inline-block border border-[#C9A24D]/60 bg-[#650E1B] px-6 py-3 text-sm sm:text-base font-medium text-[#FFF8ED]">
            {t('countdown.startedMessage')}
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2.5 sm:gap-5 max-w-xl mx-auto">
            {[
              { label: t('countdown.days'), value: formatNumber(timeLeft.days) },
              { label: t('countdown.hours'), value: formatNumber(timeLeft.hours) },
              { label: t('countdown.minutes'), value: formatNumber(timeLeft.minutes) },
              { label: t('countdown.seconds'), value: formatNumber(timeLeft.seconds) },
            ].map((slot) => (
              <div
                key={slot.label}
                className="border border-[#C9A24D]/55 bg-[#2A090F]/90 py-3 px-2 sm:py-4 sm:px-4"
              >
                <div className="font-display text-2xl sm:text-4xl font-semibold text-[#E87524] tabular-nums">
                  {slot.value}
                </div>
                <div className="text-[11px] sm:text-xs font-medium text-[#FFF8ED]/80 mt-1">
                  {slot.label}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
