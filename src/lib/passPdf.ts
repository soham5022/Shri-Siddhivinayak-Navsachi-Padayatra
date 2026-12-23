import type { SupportedLanguage } from '../types/padayatra';
import type { DigitalPassPayload } from '../types/database';
import { generateQrDataUrl } from './qrUtils';

export type PassForPdf = DigitalPassPayload;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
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
  const height = 1754; // A5 proportion at ~210 DPI
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Warm ivory temple surface
  ctx.fillStyle = '#FFF8ED';
  ctx.fillRect(0, 0, width, height);

  // Outer maroon & antique gold double border
  ctx.strokeStyle = '#650E1B';
  ctx.lineWidth = 10;
  ctx.strokeRect(32, 32, width - 64, height - 64);

  ctx.strokeStyle = '#C9A24D';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  // Header maroon sanctum banner
  ctx.fillStyle = '#650E1B';
  ctx.fillRect(52, 52, width - 104, 340);

  // Saffron accent rule under banner
  ctx.fillStyle = '#E87524';
  ctx.fillRect(52, 392, width - 104, 10);

  // Header text
  ctx.textAlign = 'center';
  ctx.fillStyle = '#C9A24D';
  ctx.font = '600 28px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText('॥ गणपती बाप्पा मोरया ॥', width / 2, 125);

  ctx.fillStyle = '#FFF8ED';
  ctx.font = '700 44px "Tiro Devanagari Marathi", "Noto Sans Devanagari", serif';
  ctx.fillText(pass.eventTitleMr, width / 2, 200);

  ctx.fillStyle = '#F6EBDA';
  ctx.font = '600 26px "Cormorant Garamond", "Inter", serif';
  ctx.fillText(pass.eventTitleEn, width / 2, 255);

  ctx.fillStyle = '#C9A24D';
  ctx.font = '600 24px "Noto Sans Devanagari", "Inter", sans-serif';
  const orgHeader = `${pass.organizerNameMr}  •  ${pass.organizerNameEn}`;
  ctx.fillText(orgHeader, width / 2, 328);

  // Pass title badge
  drawRoundedRect(ctx, width / 2 - 260, 445, 520, 68, 6);
  ctx.fillStyle = '#F6EBDA';
  ctx.fill();
  ctx.strokeStyle = '#C9A24D';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#650E1B';
  ctx.font = '700 30px "Noto Sans Devanagari", "Inter", sans-serif';
  const badgeText =
    lang === 'mr'
      ? `अधिकृत डिजिटल पदयात्रा पास (${pass.editionLabelMr})`
      : `OFFICIAL DIGITAL PADAYATRA PASS (${pass.editionLabelEn})`;
  ctx.fillText(badgeText, width / 2, 489);

  // QR Code card
  const qrDataUrl = await generateQrDataUrl(pass.qrPayload);
  const qrImage = await loadImage(qrDataUrl);

  const qrBoxSize = 460;
  const qrX = (width - qrBoxSize) / 2;
  const qrY = 560;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(qrX, qrY, qrBoxSize, qrBoxSize);
  ctx.strokeStyle = '#C9A24D';
  ctx.lineWidth = 3;
  ctx.strokeRect(qrX, qrY, qrBoxSize, qrBoxSize);

  ctx.drawImage(qrImage, qrX + 20, qrY + 20, qrBoxSize - 40, qrBoxSize - 40);

  // Verification caption under QR
  ctx.fillStyle = '#5C463B';
  ctx.font = '500 22px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(
    'प्रवेश व वितरण पडताळणीसाठी हा QR कोड स्कॅन करा  |  Scan QR for Entry Verification',
    width / 2,
    qrY + qrBoxSize + 44
  );

  // Participant details ledger box
  const boxX = 110;
  const boxY = 1110;
  const boxW = width - 220;
  const boxH = 400;

  ctx.fillStyle = '#F6EBDA';
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = '#C9A24D';
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  // Left-aligned labels & values inside ledger box
  const rows: Array<{ label: string; value: string; highlight?: boolean }> = [
    {
      label: 'भक्ताचे नाव / Participant Name',
      value: pass.participantName,
    },
    {
      label: 'नोंदणी क्रमांक / Registration ID',
      value: pass.registrationCode,
      highlight: true,
    },
    {
      label: 'पदयात्रा तारीख / Event Date',
      value:
        pass.dateConfirmed && pass.eventDate
          ? new Intl.DateTimeFormat(lang === 'mr' ? 'mr-IN' : 'en-IN', {
              dateStyle: 'full',
            }).format(new Date(pass.eventDate))
          : 'अधिकृत तारीख लवकरच जाहीर होईल / Date To Be Announced',
    },
    {
      label: 'स्थिती / Registration Status',
      value:
        pass.status === 'confirmed'
          ? 'निश्चित (Confirmed)'
          : pass.status === 'pending'
          ? 'प्रलंबित (Pending)'
          : 'रद्द (Cancelled)',
    },
  ];

  rows.forEach((row, index) => {
    const rowY = boxY + 64 + index * 92;
    if (index > 0) {
      ctx.strokeStyle = 'rgba(201, 162, 77, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(boxX + 36, rowY - 38);
      ctx.lineTo(boxX + boxW - 36, rowY - 38);
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#5C463B';
    ctx.font = '600 20px "Noto Sans Devanagari", "Inter", sans-serif';
    ctx.fillText(row.label, boxX + 42, rowY - 4);

    ctx.fillStyle = row.highlight ? '#E87524' : '#302018';
    ctx.font = row.highlight
      ? '700 32px "Inter", "Noto Sans Devanagari", monospace'
      : '700 28px "Noto Sans Devanagari", "Inter", sans-serif';
    ctx.fillText(row.value, boxX + 42, rowY + 34);
  });

  // Footer note
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5C463B';
  ctx.font = '500 20px "Noto Sans Devanagari", "Inter", sans-serif';
  const footerNote =
    (lang === 'mr' ? pass.footerNoteMr : pass.footerNoteEn) ||
    'हा पास वैयक्तिक आहे. कृपया पदयात्रेच्या दिवशी मोबाइलवर किंवा प्रिंट स्वरूपात सोबत ठेवा.';
  ctx.fillText(footerNote, width / 2, 1590);

  ctx.fillStyle = '#650E1B';
  ctx.font = '700 24px "Tiro Devanagari Marathi", "Noto Sans Devanagari", serif';
  ctx.fillText(
    `${pass.organizerNameMr} — ${pass.organizerNameEn}`,
    width / 2,
    1660
  );

  return canvas;
}

export async function downloadDigitalPassPdf(
  pass: PassForPdf,
  lang: SupportedLanguage
): Promise<void> {
  const [{ jsPDF }, canvas] = await Promise.all([
    import('jspdf'),
    renderPassCanvas(pass, lang),
  ]);
  const imgData = canvas.toDataURL('image/png', 1.0);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a5',
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
  pdf.save(`${pass.registrationCode}-Padayatra-Pass.pdf`);
}

// Re-export type compatibility helper
export type { DigitalPassPayload };
