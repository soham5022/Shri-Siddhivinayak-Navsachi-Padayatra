import { jsPDF } from 'jspdf';
import type { SupportedLanguage } from '../types/padayatra';
import type { DigitalPassPayload } from '../types/database';
import { CENTRAL_ASSETS } from '../config/assets';
import { generateQrDataUrl } from './qrUtils';

export type PassForPdf = DigitalPassPayload;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function renderPassCanvas(
  pass: PassForPdf,
  lang: SupportedLanguage
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const width = 1240;
  const height = 1754; // A5 proportion
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Divine Ivory parchment background
  ctx.fillStyle = '#FFF5DF';
  ctx.fillRect(0, 0, width, height);

  // Outer Royal Maroon & Temple Gold ornamental borders
  ctx.strokeStyle = '#450609';
  ctx.lineWidth = 10;
  ctx.strokeRect(32, 32, width - 64, height - 64);

  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 3;
  ctx.strokeRect(52, 52, width - 104, height - 104);

  // Top Royal Maroon sanctum band
  ctx.fillStyle = '#450609';
  ctx.fillRect(54, 54, width - 108, 320);

  // Subtle Siddhivinayak header artwork when loadable
  try {
    const heroImg = await loadImage(CENTRAL_ASSETS.heroSiddhivinayak);
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.drawImage(heroImg, 54, 54, width - 108, 320);
    ctx.restore();
  } catch {
    // Offline or headless environment without image asset access
  }

  // Sacred Saffron accent divider line
  ctx.fillStyle = '#F58220';
  ctx.fillRect(54, 370, width - 108, 8);

  // Invocation & Titles
  ctx.fillStyle = '#D4AF37';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText('॥ श्री गणेशाय नमः ॥   •   ॥ गणपती बाप्पा मोरया ॥', width / 2, 128);

  ctx.fillStyle = '#FFF5DF';
  ctx.font = 'bold 46px "Cormorant Garamond", "Noto Serif Devanagari", serif';
  ctx.fillText(lang === 'mr' ? pass.eventTitleMr : pass.eventTitleEn, width / 2, 208);

  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 28px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText(lang === 'mr' ? pass.organizerNameMr : pass.organizerNameEn, width / 2, 264);

  const editionNum = pass.editionNumber ?? 21;
  const editionBadgeText =
    lang === 'mr'
      ? `वर्ष ${editionNum === 21 ? '२१ वे' : editionNum} (${pass.editionLabelMr}) • अधिकृत डिजिटल पास`
      : `21st Edition (${pass.editionLabelEn}) • Official Digital Pass`;

  drawRoundedRect(ctx, width / 2 - 280, 296, 560, 48, 24);
  ctx.fillStyle = '#650E1B';
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFF5DF';
  ctx.font = 'bold 22px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText(editionBadgeText, width / 2, 328);

  // QR Code Presentation Box
  const qrSize = 470;
  const qrX = (width - qrSize) / 2;
  const qrY = 438;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48);
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 4;
  ctx.strokeRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48);

  const qrDataUrl = await generateQrDataUrl(pass.qrPayload);
  const qrImg = await loadImage(qrDataUrl);
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  ctx.fillStyle = '#650E1B';
  ctx.font = '500 20px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText(
    lang === 'mr'
      ? 'QR कोडमध्ये कोणतीही वैयक्तिक माहिती नसून केवळ सुरक्षित पडताळणी टोकन आहे.'
      : 'QR contains an opaque verification token only — never personal data.',
    width / 2,
    qrY + qrSize + 66
  );

  // Participant Credential Box
  const boxX = 110;
  const boxY = 1030;
  const boxW = width - 220;
  const boxH = 520;
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 12);
  ctx.fillStyle = '#FAF0D7';
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const formattedDate =
    pass.dateConfirmed && pass.eventDate
      ? new Intl.DateTimeFormat(lang === 'mr' ? 'mr-IN' : 'en-IN', {
          dateStyle: 'full',
          timeStyle: 'short',
          timeZone: 'Asia/Kolkata',
        }).format(new Date(pass.eventDate))
      : lang === 'mr'
        ? 'अधिकृत तारीख लवकरच जाहीर होईल'
        : 'Official date to be announced soon';

  const rows: Array<{ label: string; value: string; mono?: boolean }> = [
    {
      label: lang === 'mr' ? 'भक्ताचे नाव' : 'Participant Name',
      value: pass.participantName,
    },
    {
      label: lang === 'mr' ? 'नोंदणी क्रमांक' : 'Registration ID',
      value: pass.registrationCode,
      mono: true,
    },
    {
      label: lang === 'mr' ? 'पदयात्रा दिनांक' : 'Padayatra Date',
      value: formattedDate,
    },
    {
      label: lang === 'mr' ? 'मार्ग' : 'Sacred Route',
      value:
        lang === 'mr'
          ? 'श्री सिद्धिविनायक मंदिर, ऐरोली → प्रभादेवी, दादर'
          : 'Shri Siddhivinayak Mandir, Airoli → Prabhadevi, Dadar',
    },
  ];

  ctx.textAlign = 'left';
  rows.forEach((row, idx) => {
    const rowY = boxY + 56 + idx * 116;
    if (idx > 0) {
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(boxX + 36, rowY - 36);
      ctx.lineTo(boxX + boxW - 36, rowY - 36);
      ctx.stroke();
    }
    ctx.fillStyle = '#9E3E00';
    ctx.font = 'bold 20px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillText(row.label, boxX + 42, rowY);

    ctx.fillStyle = row.mono ? '#450609' : '#160B07';
    ctx.font = row.mono
      ? 'bold 34px "Courier New", monospace'
      : 'bold 30px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillText(row.value, boxX + 42, rowY + 42);
  });

  // Footer benediction
  ctx.textAlign = 'center';
  ctx.fillStyle = '#450609';
  ctx.font = '600 22px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText(
    lang === 'mr'
      ? 'श्रद्धा • भक्ती • सेवा • संकल्प  |  अपना फाउंडेशन, ऐरोली'
      : 'Faith • Devotion • Service • Commitment  |  Apna Foundation, Airoli',
    width / 2,
    height - 96
  );

  return canvas;
}

export async function downloadDigitalPassPdf(
  pass: PassForPdf,
  lang: SupportedLanguage
): Promise<void> {
  const canvas = await renderPassCanvas(pass, lang);
  const imgData = canvas.toDataURL('image/jpeg', 0.94);
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a5',
  });
  pdf.addImage(imgData, 'JPEG', 0, 0, 148, 210);
  pdf.save(`Padayatra-Pass-${pass.registrationCode}.pdf`);
}
