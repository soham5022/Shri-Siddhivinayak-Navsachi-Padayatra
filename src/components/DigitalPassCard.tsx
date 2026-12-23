import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Printer, ShieldCheck, Calendar, Hash, User } from 'lucide-react';
import {
  SacredDivider,
  SacredKalashCrest,
  TempleCornerOrnament,
  TwentyOneEditionCrest,
} from './SacredMotifs';
import { CENTRAL_ASSETS } from '../config/assets';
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

  const formattedEventDate =
    pass.dateConfirmed && pass.eventDate
      ? new Intl.DateTimeFormat(lang === 'mr' ? 'mr-IN' : 'en-IN', {
          dateStyle: 'full',
          timeStyle: 'short',
          timeZone: 'Asia/Kolkata',
        }).format(new Date(pass.eventDate))
      : t('pass.dateTbd');

  const statusText =
    pass.status === 'confirmed'
      ? t('pass.statusConfirmed')
      : pass.status === 'pending'
        ? t('pass.statusPending')
        : t('pass.statusCancelled');

  const editionNum = pass.editionNumber ?? 21;
  const crestLabel = lang === 'mr' ? toDevanagariDigits(editionNum) : String(editionNum);

  return (
    <div className="space-y-5">
      {/* Printable Ceremonial Invitation + Official Pass Card */}
      <article className="print-pass-container relative mx-auto max-w-lg overflow-hidden border-2 border-[#D4AF37] bg-[#FFF5DF] shadow-xl">
        {/* Top Temple Sanctum Banner */}
        <div className="relative overflow-hidden border-b-2 border-[#D4AF37] bg-[#450609] px-6 py-6 text-center text-[#FFF5DF]">
          <img
            src={CENTRAL_ASSETS.heroSiddhivinayak}
            alt={t('hero.imageAlt')}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
            aria-hidden="true"
          />
          <div className="relative z-10 flex flex-col items-center">
            <div className="mb-3 flex items-center justify-center gap-3">
              <SacredKalashCrest className="h-8 w-8 shrink-0 text-[#D4AF37]" />
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
                {t('common.eventInvocation')}
              </span>
              <TwentyOneEditionCrest
                className="h-14 w-14 shrink-0"
                label={crestLabel}
                lang={lang}
              />
            </div>

            <h2 className="font-display devanagari-safe text-xl font-bold text-[#FFF5DF] sm:text-2xl">
              {lang === 'mr' ? pass.eventTitleMr : pass.eventTitleEn}
            </h2>
            <p className="mt-1 devanagari-safe text-xs font-medium text-[#D4AF37] sm:text-sm">
              {lang === 'mr' ? pass.organizerNameMr : pass.organizerNameEn}
            </p>
          </div>
        </div>

        {/* Invitation Inner Frame Body */}
        <div className="relative p-6 sm:p-8">
          <TempleCornerOrnament className="pointer-events-none absolute top-2 left-2 h-7 w-7 text-[#D4AF37]/80" />
          <TempleCornerOrnament className="pointer-events-none absolute top-2 right-2 h-7 w-7 rotate-90 text-[#D4AF37]/80" />
          <TempleCornerOrnament className="pointer-events-none absolute bottom-2 right-2 h-7 w-7 rotate-180 text-[#D4AF37]/80" />
          <TempleCornerOrnament className="pointer-events-none absolute bottom-2 left-2 h-7 w-7 -rotate-90 text-[#D4AF37]/80" />

          <div className="mb-5 text-center">
            <span className="inline-flex items-center gap-1.5 border border-[#D4AF37] bg-[#FAF0D7] px-3.5 py-1 text-xs font-semibold text-[#450609]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#F58220]" aria-hidden="true" />
              <span>
                {t('pass.badgeLabel')} ({lang === 'mr' ? 'वर्ष २१ वे' : '21st Edition'})
              </span>
            </span>
          </div>

          {/* High-Contrast Opaque Cryptographic QR Block */}
          <div className="mb-6 flex flex-col items-center">
            <div className="border-2 border-[#D4AF37] bg-white p-4 shadow-xs">
              {qrImageUrl ? (
                <img
                  src={qrImageUrl}
                  alt={t('pass.qrAlt', { code: pass.registrationCode })}
                  className="h-48 w-48 object-contain sm:h-52 sm:w-52"
                />
              ) : (
                <div className="flex h-48 w-48 items-center justify-center text-xs text-[#650E1B] sm:h-52 sm:w-52">
                  {t('common.loading')}
                </div>
              )}
            </div>
            <p className="mt-2.5 max-w-xs text-center text-[11px] leading-relaxed text-[#650E1B]">
              {t('pass.qrNote')}
            </p>
          </div>

          <SacredDivider className="mx-auto mb-5 w-32 text-[#D4AF37]" />

          {/* Participant Credential Ledger */}
          <dl className="divide-y divide-[#D4AF37]/35 border border-[#D4AF37]/60 bg-[#FAF0D7]/75">
            <div className="flex items-start gap-3 px-4 py-3">
              <User className="mt-1 h-4 w-4 shrink-0 text-[#F58220]" aria-hidden="true" />
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-[#9E3E00]">
                  {t('pass.nameLabel')}
                </dt>
                <dd className="font-display devanagari-safe text-lg font-bold text-[#160B07]">
                  {pass.participantName}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3 px-4 py-3">
              <Hash className="mt-1 h-4 w-4 shrink-0 text-[#F58220]" aria-hidden="true" />
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-[#9E3E00]">
                  {t('pass.regIdLabel')}
                </dt>
                <dd className="font-mono text-base font-bold tracking-wider text-[#450609] sm:text-lg">
                  {pass.registrationCode}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3 px-4 py-3">
              <Calendar className="mt-1 h-4 w-4 shrink-0 text-[#F58220]" aria-hidden="true" />
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-[#9E3E00]">
                  {t('pass.dateLabel')}
                </dt>
                <dd className="devanagari-safe text-sm font-medium text-[#160B07]">
                  {formattedEventDate}
                </dd>
              </div>
            </div>

            <div className="flex items-center justify-between px-4 py-3">
              <dt className="text-xs font-semibold text-[#650E1B]">{t('pass.statusLabel')}</dt>
              <dd
                className={`px-2.5 py-0.5 text-xs font-semibold ${
                  pass.status === 'confirmed'
                    ? 'border border-emerald-800/30 bg-emerald-900/10 text-emerald-900'
                    : pass.status === 'pending'
                      ? 'border border-amber-800/30 bg-amber-900/10 text-amber-900'
                      : 'border border-red-800/30 bg-red-900/10 text-red-900'
                }`}
              >
                {statusText}
              </dd>
            </div>
          </dl>

          {(pass.footerNoteMr || pass.footerNoteEn) && (
            <p className="mt-4 text-center devanagari-safe text-xs text-[#650E1B]">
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
