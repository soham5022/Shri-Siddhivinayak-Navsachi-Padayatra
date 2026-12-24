import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Clock, Download, Hash, MapPin, Printer, User } from 'lucide-react';
import {
  SacredDivider,
  TempleCornerOrnament,
  TwentyOneEditionCrest,
} from './SacredMotifs';
import { CENTRAL_ASSETS } from '../config/assets';
import { formatEventDateDisplay } from '../lib/dateUtils';
import { generateQrDataUrl } from '../lib/qrUtils';
import { downloadDigitalPassPdf } from '../lib/passPdf';
import type { DigitalPassPayload } from '../types/database';
import type { SupportedLanguage } from '../types/padayatra';

interface DigitalPassCardProps {
  pass: DigitalPassPayload;
}

const toDevanagariDigits = (val: number): string =>
  String(val).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)] ?? d);

export const DigitalPassCard: React.FC<DigitalPassCardProps> = ({ pass }) => {
  const { t, i18n } = useTranslation();
  const lang: SupportedLanguage = i18n.language === 'en' ? 'en' : 'mr';
  const [qrImageUrl, setQrImageUrl] = useState<string>('');
  const [downloading, setDownloading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void generateQrDataUrl(pass.qrPayload).then((url) => {
      if (active) setQrImageUrl(url);
    });
    return () => {
      active = false;
    };
  }, [pass.qrPayload]);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    setPdfError(null);
    try {
      await downloadDigitalPassPdf(pass, lang);
    } catch {
      setPdfError(t('pass.pdfError'));
    } finally {
      setDownloading(false);
    }
  };

  const formattedSchedule =
    pass.dateConfirmed && pass.eventDate
      ? formatEventDateDisplay(pass.eventDate, lang, 'Asia/Kolkata')
      : null;

  const statusText =
    pass.status === 'confirmed'
      ? t('pass.statusConfirmed')
      : pass.status === 'pending'
        ? t('pass.statusPending')
        : t('pass.statusCancelled');

  const editionNum = pass.editionNumber ?? 21;
  const crestLabel = lang === 'mr' ? toDevanagariDigits(editionNum) : String(editionNum);
  const isTest =
    pass.recordEnvironment === 'test' || pass.registrationCode.startsWith('TEST-');

  return (
    <div className="space-y-4">
      {/* Compact Royal Invitation + Official Devotional Credential */}
      <article className="print-pass-container relative mx-auto max-w-lg overflow-hidden border-2 border-[#D4AF37] bg-[#FFF5DF] shadow-lg">
        {isTest && (
          <div
            role="status"
            className="border-b-2 border-red-800 bg-red-700 px-4 py-1.5 text-center text-xs font-extrabold uppercase tracking-widest text-white"
          >
            TEST PASS — NOT VALID FOR ENTRY • चाचणी पास
          </div>
        )}

        {/* Ceremonial Pass Header with Small Framed Deity Emblem */}
        <header className="border-b-2 border-[#D4AF37] bg-[#450609] px-5 py-4 text-center text-[#FFF5DF]">
          <p className="devanagari-safe text-[11px] font-bold tracking-[0.18em] text-[#D4AF37]">
            ॥ श्री गणेशाय नमः ॥
          </p>

          <div className="mt-2.5 flex items-center justify-center gap-3.5">
            <img
              src={CENTRAL_ASSETS.heroSiddhivinayak}
              alt={t('hero.imageAlt')}
              className="h-12 w-12 shrink-0 rounded-full border-2 border-[#D4AF37] object-cover object-[center_42%]"
            />
            <div className="min-w-0 text-left">
              <p className="devanagari-safe text-[11px] font-semibold text-[#F58220]">
                {lang === 'mr' ? pass.organizerNameMr : pass.organizerNameEn}
              </p>
              <h2 className="font-display devanagari-safe text-lg font-bold leading-snug text-[#FFF5DF] sm:text-xl">
                {lang === 'mr' ? pass.eventTitleMr : pass.eventTitleEn}
              </h2>
            </div>
            <TwentyOneEditionCrest
              className="h-11 w-11 shrink-0"
              label={crestLabel}
              subLabel={t('legacy.emblemSub')}
            />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 border-t border-[#D4AF37]/30 pt-2 text-[11px]">
            <span className="font-bold tracking-wider text-[#D4AF37]">
              {t('pass.editionBanner')}
            </span>
            <span className="text-[#D4AF37]/60" aria-hidden="true">
              •
            </span>
            <span className="font-semibold text-[#FFF5DF]">{t('pass.badgeLabel')}</span>
          </div>
        </header>

        {/* Credential Ledger + Clean High-Contrast QR Zone */}
        <div className="relative px-5 py-5 sm:px-6">
          {isTest && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden select-none"
            >
              <span className="-rotate-20 border-4 border-red-700/45 bg-red-50/40 px-4 py-1.5 text-center text-lg font-black uppercase tracking-widest text-red-800/40 sm:text-xl">
                TEST PASS — NOT VALID FOR ENTRY
              </span>
            </div>
          )}

          <TempleCornerOrnament className="pointer-events-none absolute top-1.5 left-1.5 h-6 w-6 text-[#D4AF37]/75" />
          <TempleCornerOrnament className="pointer-events-none absolute top-1.5 right-1.5 h-6 w-6 rotate-90 text-[#D4AF37]/75" />
          <TempleCornerOrnament className="pointer-events-none absolute bottom-1.5 right-1.5 h-6 w-6 rotate-180 text-[#D4AF37]/75" />
          <TempleCornerOrnament className="pointer-events-none absolute bottom-1.5 left-1.5 h-6 w-6 -rotate-90 text-[#D4AF37]/75" />

          {/* Identity Banner (Participant Name + Registration ID + Status) */}
          <div className="border border-[#D4AF37]/60 bg-[#FAF0D7]/90 px-4 py-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-[#9E3E00]" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-[#9E3E00]">
                    {t('pass.nameLabel')}
                  </dt>
                  <dd className="font-display devanagari-safe truncate text-lg font-bold text-[#160B07] sm:text-xl">
                    {pass.participantName}
                  </dd>
                </div>
              </div>

              <span
                className={`shrink-0 px-2.5 py-0.5 text-[11px] font-bold ${
                  pass.status === 'confirmed'
                    ? 'border border-emerald-800/35 bg-emerald-900/10 text-emerald-900'
                    : pass.status === 'pending'
                      ? 'border border-amber-800/35 bg-amber-900/10 text-amber-900'
                      : 'border border-red-800/35 bg-red-900/10 text-red-900'
                }`}
              >
                {statusText}
              </span>
            </div>

            <div className="mt-2.5 flex items-center gap-2 border-t border-[#D4AF37]/30 pt-2">
              <Hash className="h-3.5 w-3.5 shrink-0 text-[#9E3E00]" aria-hidden="true" />
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#9E3E00]">
                {t('pass.regIdLabel')}:
              </span>
              <span className="font-mono text-sm font-bold tracking-wider text-[#450609] sm:text-base">
                {pass.registrationCode}
              </span>
            </div>
          </div>

          {/* Balanced Middle Band: Clean White QR Box (Left/Top) + Schedule/Route Details (Right/Bottom) */}
          <div className="mt-4 grid items-center gap-4 sm:grid-cols-12">
            {/* Pure White High-Contrast QR Zone (No Background Imagery) */}
            <div className="flex flex-col items-center sm:col-span-5">
              <div className="border-2 border-[#D4AF37] bg-[#FFFFFF] p-2">
                {qrImageUrl ? (
                  <img
                    src={qrImageUrl}
                    alt={t('pass.qrAlt', { code: pass.registrationCode })}
                    className="h-36 w-36 object-contain sm:h-36 sm:w-36"
                  />
                ) : (
                  <div className="flex h-36 w-36 items-center justify-center bg-white text-xs text-[#650E1B]">
                    {t('common.loading')}
                  </div>
                )}
              </div>
            </div>

            {/* Event Date, Time & Sacred Endpoints */}
            <dl className="space-y-2.5 border border-[#D4AF37]/45 bg-[#FAF0D7]/60 p-3.5 text-xs sm:col-span-7">
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9E3E00]" aria-hidden="true" />
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-[#9E3E00]">
                    {t('pass.dateLabel')}
                  </dt>
                  <dd className="devanagari-safe font-semibold text-[#160B07]">
                    {formattedSchedule ? formattedSchedule.dateText : t('pass.dateTbd')}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2 border-t border-[#D4AF37]/25 pt-2">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9E3E00]" aria-hidden="true" />
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-[#9E3E00]">
                    {t('pass.timeLabel')}
                  </dt>
                  <dd className="devanagari-safe font-semibold text-[#160B07]">
                    {formattedSchedule ? formattedSchedule.timeText : t('pass.timePending')}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2 border-t border-[#D4AF37]/25 pt-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9E3E00]" aria-hidden="true" />
                <div className="space-y-1">
                  <div>
                    <dt className="text-[10px] font-bold uppercase tracking-wide text-[#9E3E00]">
                      {t('pass.startLabel')}
                    </dt>
                    <dd className="devanagari-safe font-medium text-[#160B07]">
                      {t('pass.startValue')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-bold uppercase tracking-wide text-[#9E3E00]">
                      {t('pass.destLabel')}
                    </dt>
                    <dd className="devanagari-safe font-medium text-[#160B07]">
                      {t('pass.destValue')}
                    </dd>
                  </div>
                </div>
              </div>
            </dl>
          </div>

          <SacredDivider className="mx-auto my-3.5 w-28 text-[#D4AF37]" />

          <p className="text-center devanagari-safe text-xs font-medium text-[#450609]">
            {t('pass.qrNote')}
          </p>

          {(pass.footerNoteMr || pass.footerNoteEn) && (
            <p className="mt-1.5 text-center devanagari-safe text-[11px] text-[#650E1B]">
              {lang === 'mr' ? pass.footerNoteMr : pass.footerNoteEn}
            </p>
          )}
        </div>
      </article>

      {pdfError && (
        <div
          role="alert"
          className="no-print mx-auto max-w-lg border border-red-700/40 bg-red-50 px-4 py-3 text-center text-sm text-red-900"
        >
          {pdfError}
        </div>
      )}

      {/* Download & Print Controls */}
      <div className="no-print flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => void handleDownloadPdf()}
          disabled={downloading}
          className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 border border-[#D4AF37] bg-[#450609] px-6 py-2.5 text-sm font-semibold text-[#FFF5DF] transition-colors hover:bg-[#650E1B] disabled:opacity-60"
        >
          <Download className="h-4 w-4 text-[#F58220]" aria-hidden="true" />
          <span>{downloading ? t('pass.downloadingPdf') : t('pass.downloadPdfBtn')}</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 border border-[#D4AF37] bg-[#FFF5DF] px-6 py-2.5 text-sm font-semibold text-[#450609] transition-colors hover:bg-[#FAF0D7]"
        >
          <Printer className="h-4 w-4 text-[#F58220]" aria-hidden="true" />
          <span>{t('pass.printBtn')}</span>
        </button>
      </div>
    </div>
  );
};
