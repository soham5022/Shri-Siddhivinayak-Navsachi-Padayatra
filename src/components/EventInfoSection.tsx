import React from 'react';
import { Calendar, Clock, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePublicEvent } from '../context/EventContext';
import { LotusMedallion, SacredDivider, TempleCornerOrnament } from './SacredMotifs';

interface InfoItem {
  key: string;
  label: string;
  value: string;
}

export const EventInfoSection: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { bundle } = usePublicEvent();
  const isMarathi = i18n.language !== 'en';
  const { event, settings, scheduleItems } = bundle;
  const infoItems = t('eventInfo.items', { returnObjects: true }) as InfoItem[];

  const formattedConfirmedDate =
    event.date_confirmed && event.event_date
      ? new Intl.DateTimeFormat(isMarathi ? 'mr-IN' : 'en-IN', {
          dateStyle: 'full',
          timeStyle: 'short',
          timeZone: event.timezone || 'Asia/Kolkata',
        }).format(new Date(event.event_date))
      : null;

  const scheduleConfirmed = Boolean(settings.schedule_confirmed) && scheduleItems.length > 0;

  return (
    <section
      id="schedule"
      className="relative bg-[#FFF5DF] py-16 sm:py-24"
    >
      <span id="programme" className="sr-only" aria-hidden="true" />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9E3E00]">
            {t('eventInfo.eyebrow')}
          </p>
          <h2 className="mt-2 font-display devanagari-safe text-3xl font-bold text-[#450609] sm:text-4xl">
            {t('eventInfo.title')}
          </h2>
          <SacredDivider className="mx-auto my-5 w-40 text-[#D4AF37]" />
          <p className="mx-auto max-w-2xl devanagari-safe text-sm text-[#160B07]/85 sm:text-base">
            {t('eventInfo.subtitle')}
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          {/* Preliminary / Confirmed Event Facts */}
          <div className="relative border border-[#D4AF37]/45 bg-[#FAF0D7]/75 p-6 sm:p-8 lg:col-span-5">
            <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-8 w-8 text-[#D4AF37]/75" />
            <h3 className="flex items-center gap-2 font-display devanagari-safe text-xl font-bold text-[#450609]">
              <Calendar className="h-5 w-5 text-[#9E3E00]" aria-hidden="true" />
              <span>{t('eventInfo.eyebrow')}</span>
            </h3>

            <dl className="mt-5 divide-y divide-[#D4AF37]/25">
              {Array.isArray(infoItems) &&
                infoItems.map((item) => {
                  let displayValue = item.value;
                  if (item.key === 'date' && formattedConfirmedDate) {
                    displayValue = `${formattedConfirmedDate} (${t('countdown.timezoneLabel')})`;
                  } else if (item.key === 'schedule' && scheduleConfirmed) {
                    displayValue = t('eventInfo.scheduleConfirmedText');
                  }
                  return (
                    <div key={item.key} className="py-3.5">
                      <dt className="text-xs font-bold uppercase tracking-wider text-[#9E3E00]">
                        {item.label}
                      </dt>
                      <dd className="mt-1 devanagari-safe text-sm font-semibold text-[#160B07]">
                        {displayValue}
                      </dd>
                    </div>
                  );
                })}
            </dl>

            <p className="mt-5 border-t border-[#D4AF37]/30 pt-4 devanagari-safe text-xs leading-relaxed text-[#650E1B]">
              {t('eventInfo.honestyNote')}
            </p>
          </div>

          {/* Traditional Vertical Sacred Programme Timeline */}
          <div className="relative border border-[#D4AF37]/45 bg-[#FFF5DF] p-6 sm:p-8 lg:col-span-7">
            <TempleCornerOrnament className="pointer-events-none absolute top-2 right-2 h-8 w-8 rotate-90 text-[#D4AF37]/75" />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display devanagari-safe text-xl font-bold text-[#450609]">
                <Clock className="h-5 w-5 text-[#9E3E00]" aria-hidden="true" />
                <span>{t('eventInfo.scheduleTitle')}</span>
              </h3>
              <span className="border border-[#D4AF37]/50 bg-[#FAF0D7] px-3 py-1 text-xs font-semibold text-[#650E1B]">
                {scheduleConfirmed
                  ? t('eventInfo.confirmedScheduleBadge')
                  : t('common.comingSoonShort')}
              </span>
            </div>

            {scheduleConfirmed ? (
              <div className="mt-6">
                <p className="mb-6 flex items-center gap-2 border border-[#D4AF37]/30 bg-[#FAF0D7]/70 px-4 py-2.5 devanagari-safe text-xs font-medium text-[#450609]">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#F58220]" aria-hidden="true" />
                  <span>{t('eventInfo.timeSlotNote')}</span>
                </p>

                <ol className="relative ml-4 space-y-6 border-l-2 border-[#D4AF37]/60 pl-7">
                  {scheduleItems.map((entry, idx) => {
                    const timeLabel = (
                      isMarathi ? entry.time_label_mr : entry.time_label_en
                    )?.trim();
                    const title = isMarathi ? entry.title_mr : entry.title_en;
                    const description = (
                      isMarathi ? entry.description_mr : entry.description_en
                    )?.trim();

                    return (
                      <li key={entry.id} className="relative">
                        <span
                          className="absolute -left-[39px] top-1 flex h-6 w-6 items-center justify-center rounded-full border border-[#D4AF37] bg-[#450609] text-[11px] font-bold text-[#D4AF37]"
                          aria-hidden="true"
                        >
                          {idx + 1}
                        </span>
                        {timeLabel && (
                          <p className="text-xs font-bold uppercase tracking-wider text-[#9E3E00]">
                            {timeLabel}
                          </p>
                        )}
                        <h4 className="font-display devanagari-safe text-lg font-bold text-[#450609]">
                          {title}
                        </h4>
                        {description && (
                          <p className="mt-1 devanagari-safe text-sm leading-relaxed text-[#160B07]/80">
                            {description}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            ) : (
              <div className="mt-6 border border-dashed border-[#D4AF37]/60 bg-[#FAF0D7]/55 p-8 text-center">
                <LotusMedallion className="mx-auto h-12 w-12" />
                <p className="mt-4 devanagari-safe text-sm leading-relaxed text-[#160B07]/85">
                  {t('eventInfo.schedulePending')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
