import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Printer, ShieldCheck, Calendar, Hash, User } from 'lucide-react';
import { SacredKalashCrest, TempleDivider } from './SacredMotifs';
import { generateQrDataUrl } from '../lib/qrUtils';
import { downloadDigitalPassPdf } from '../lib/passPdf';
import type { DigitalPassPayload } from '../types/database';
import type { SupportedLanguage } from '../types/padayatra';

interface DigitalPassCardProps {
  pass: DigitalPassPayload;
}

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
        }).format(new Date(pass.eventDate))
      : t('pass.dateTbd');

  const statusText =
    pass.status === 'confirmed'
      ? t('pass.statusConfirmed')
      : pass.status === 'pending'
      ? t('pass.statusPending')
      : t('pass.statusCancelled');

  return (
    <div className="space-y-5">
      {/* Printable Pass Card */}
      <article className="print-pass-container relative border-2 border-[#650E1B] bg-[#FFF8ED] shadow-lg overflow-hidden max-w-lg mx-auto">
        {/* Top Sanctum Header */}
        <div className="bg-[#650E1B] text-[#FFF8ED] px-6 py-5 text-center border-b-4 border-[#E87524]">
          <div className="flex items-center justify-center gap-2.5 mb-2">
            <SacredKalashCrest className="h-9 w-9 shrink-0" />
            <span className="text-xs font-semibold tracking-widest uppercase text-[#C9A24D]">
              {t('common.eventInvocation')}
            </span>
          </div>
          <h2 className="font-display devanagari-safe text-xl sm:text-2xl font-semibold text-[#FFF8ED]">
            {lang === 'mr' ? pass.eventTitleMr : pass.eventTitleEn}
          </h2>
          <p className="text-xs sm:text-sm text-[#C9A24D] mt-1 font-medium">
            {lang === 'mr' ? pass.organizerNameMr : pass.organizerNameEn}
          </p>
        </div>

        {/* Pass Body */}
        <div className="p-6 sm:p-7">
          <div className="text-center mb-5">
            <span className="inline-flex items-center gap-1.5 border border-[#C9A24D] bg-[#F6EBDA] px-3.5 py-1 text-xs font-semibold text-[#650E1B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#E87524]" aria-hidden="true" />
              <span>
                {t('pass.badgeLabel')} ({lang === 'mr' ? pass.editionLabelMr : pass.editionLabelEn})
              </span>
            </span>
          </div>

          {/* QR Block */}
          <div className="flex flex-col items-center mb-6">
            <div className="border-2 border-[#C9A24D] bg-white p-3 shadow-xs">
              {qrImageUrl ? (
                <img
                  src={qrImageUrl}
                  alt={t('pass.qrAlt', { code: pass.registrationCode })}
                  className="h-48 w-48 sm:h-52 sm:w-52 object-contain"
                />
              ) : (
                <div className="h-48 w-48 sm:h-52 sm:w-52 flex items-center justify-center text-xs text-[#5C463B]">
                  {t('common.loading')}
                </div>
              )}
            </div>
            <p className="mt-2.5 text-[11px] text-center text-[#5C463B] max-w-xs leading-relaxed">
              {t('pass.qrNote')}
            </p>
          </div>

          <TempleDivider className="mb-5" />

          {/* Participant Metadata Ledger */}
          <dl className="border border-[#C9A24D]/60 bg-[#F6EBDA]/65 divide-y divide-[#C9A24D]/35">
            <div className="px-4 py-3 flex items-start gap-3">
              <User className="h-4 w-4 text-[#E87524] shrink-0 mt-1" aria-hidden="true" />
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#5C463B]">
                  {t('pass.nameLabel')}
                </dt>
                <dd className="font-display devanagari-safe text-lg font-semibold text-[#302018]">
                  {pass.participantName}
                </dd>
              </div>
            </div>

            <div className="px-4 py-3 flex items-start gap-3">
              <Hash className="h-4 w-4 text-[#E87524] shrink-0 mt-1" aria-hidden="true" />
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#5C463B]">
                  {t('pass.regIdLabel')}
                </dt>
                <dd className="font-mono text-base sm:text-lg font-bold tracking-wider text-[#650E1B]">
                  {pass.registrationCode}
                </dd>
              </div>
            </div>

            <div className="px-4 py-3 flex items-start gap-3">
              <Calendar className="h-4 w-4 text-[#E87524] shrink-0 mt-1" aria-hidden="true" />
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#5C463B]">
                  {t('pass.dateLabel')}
                </dt>
                <dd className="text-sm font-medium text-[#302018]">{formattedEventDate}</dd>
              </div>
            </div>

            <div className="px-4 py-3 flex items-center justify-between">
              <dt className="text-xs font-semibold text-[#5C463B]">{t('pass.statusLabel')}</dt>
              <dd
                className={`px-2.5 py-0.5 text-xs font-semibold ${
                  pass.status === 'confirmed'
                    ? 'bg-emerald-900/10 text-emerald-900 border border-emerald-800/30'
                    : pass.status === 'pending'
                    ? 'bg-amber-900/10 text-amber-900 border border-amber-800/30'
                    : 'bg-red-900/10 text-red-900 border border-red-800/30'
                }`}
              >
                {statusText}
              </dd>
            </div>
          </dl>

          {(pass.footerNoteMr || pass.footerNoteEn) && (
            <p className="mt-4 text-center text-xs text-[#5C463B]">
              {lang === 'mr' ? pass.footerNoteMr : pass.footerNoteEn}
            </p>
          )}
        </div>
      </article>

      {pdfError && (
        <div
          role="alert"
          className="no-print max-w-lg mx-auto border border-red-700/40 bg-red-50 px-4 py-3 text-sm text-red-900 text-center"
        >
          {pdfError}
        </div>
      )}

      {/* Download & Print Controls */}
      <div className="no-print flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleDownloadPdf}
          disabled={downloading}
          className="inline-flex min-h-[46px] items-center gap-2 bg-[#650E1B] px-6 py-2.5 text-sm font-semibold text-[#FFF8ED] border border-[#C9A24D]/70 hover:bg-[#440710] disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Download className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          <span>{downloading ? t('pass.downloadingPdf') : t('pass.downloadPdfBtn')}</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[46px] items-center gap-2 border border-[#C9A24D] bg-[#FFF8ED] px-6 py-2.5 text-sm font-semibold text-[#650E1B] hover:bg-[#F6EBDA] transition-colors cursor-pointer"
        >
          <Printer className="h-4 w-4 text-[#E87524]" aria-hidden="true" />
          <span>{t('pass.printBtn')}</span>
        </button>
      </div>
    </div>
  );
};
