import { jsPDF } from 'jspdf';
import type { SupportedLanguage } from '../types/padayatra';
import type { DigitalPassPayload } from '../types/database';
import { CENTRAL_ASSETS } from '../config/assets';
import { formatEventDateDisplay } from './dateUtils';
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

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    const measured =
      typeof ctx.measureText === 'function' ? ctx.measureText(candidate).width : candidate.length * 14;
    if (measured <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export async function renderPassCanvas(
  pass: PassForPdf,
  lang: SupportedLanguage
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const width = 1240;
  const height = 1754; // A5 portrait at 210x148mm scale
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Warm Ivory canvas background
  ctx.fillStyle = '#FFF5DF';
  ctx.fillRect(0, 0, width, height);

  // Traditional outer Royal Maroon & Temple Gold borders
  ctx.strokeStyle = '#450609';
  ctx.lineWidth = 10;
  ctx.strokeRect(32, 32, width - 64, height - 64);

  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 3;
  ctx.strokeRect(52, 52, width - 104, height - 104);

  // Top Royal Maroon Header Sanctum (clean solid maroon, zero overlap over QR below)
  ctx.fillStyle = '#450609';
  ctx.fillRect(54, 54, width - 108, 300);

  // Sacred Saffron accent divider line
  ctx.fillStyle = '#F58220';
  ctx.fillRect(54, 350, width - 108, 7);

  // Restrained Small Circular Bappa Portrait inside Left Header Frame
  try {
    const heroImg = await loadImage(CENTRAL_ASSETS.heroSiddhivinayak);
    const thumbSize = 140;
    const thumbX = 96;
    const thumbY = 146;
    ctx.save();
    ctx.beginPath();
    ctx.arc(thumbX + thumbSize / 2, thumbY + thumbSize / 2, thumbSize / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(heroImg, thumbX, thumbY, thumbSize, thumbSize);
    ctx.restore();

    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(thumbX + thumbSize / 2, thumbY + thumbSize / 2, thumbSize / 2, 0, Math.PI * 2);
    ctx.stroke();
  } catch {
    // Offline or headless render without asset access
  }

  // Header Lockup
  ctx.fillStyle = '#D4AF37';
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('॥ श्री गणेशाय नमः ॥', width / 2 + 30, 108);

  ctx.fillStyle = '#F58220';
  ctx.font = '600 24px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    lang === 'mr' ? pass.organizerNameMr : pass.organizerNameEn,
    width / 2 + 30,
    152
  );

  ctx.fillStyle = '#FFF5DF';
  ctx.font = 'bold 42px "Noto Serif Devanagari", "Cormorant Garamond", serif';
  ctx.fillText(
    lang === 'mr' ? pass.eventTitleMr : pass.eventTitleEn,
    width / 2 + 30,
    210
  );

  drawRoundedRect(ctx, width / 2 - 280, 248, 620, 52, 26);
  ctx.fillStyle = '#650E1B';
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFF5DF';
  ctx.font = 'bold 22px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(
    lang === 'mr'
      ? '२१ वे पर्व — २०२७  •  अधिकृत डिजिटल पदयात्रा पास'
      : '21st Edition — 2027  •  Official Digital Padayatra Pass',
    width / 2 + 30,
    282
  );

  // High-Contrast Crisp Pure White QR Container (Appropriately Sized with 4-module White Quiet Zone)
  const qrSize = 360;
  const qrPad = 24;
  const qrX = (width - qrSize) / 2;
  const qrY = 408;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(qrX - qrPad, qrY - qrPad, qrSize + qrPad * 2, qrSize + qrPad * 2);
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 4;
  ctx.strokeRect(qrX - qrPad, qrY - qrPad, qrSize + qrPad * 2, qrSize + qrPad * 2);

  const qrDataUrl = await generateQrDataUrl(pass.qrPayload);
  const qrImg = await loadImage(qrDataUrl);
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  ctx.fillStyle = '#450609';
  ctx.textAlign = 'center';
  ctx.font = '600 22px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(
    lang === 'mr'
      ? 'नोंदणी पडताळणीसाठी हा QR कोड अधिकृत स्वयंसेवकांना दाखवा.'
      : 'Show this QR code to an authorized volunteer for registration verification.',
    width / 2,
    qrY + qrSize + 68
  );

  // Structured Compact Participant Credential Ledger (7 Fields, Zero Empty Void)
  const formattedSchedule =
    pass.dateConfirmed && pass.eventDate
      ? formatEventDateDisplay(pass.eventDate, lang, 'Asia/Kolkata')
      : null;

  const statusText =
    pass.status === 'confirmed'
      ? lang === 'mr'
        ? 'निश्चित (Confirmed)'
        : 'Confirmed'
      : pass.status === 'pending'
        ? lang === 'mr'
          ? 'प्रलंबित (Pending)'
          : 'Pending'
        : lang === 'mr'
          ? 'रद्द (Cancelled)'
          : 'Cancelled';

  const boxX = 96;
  const boxY = 890;
  const boxW = width - 192;
  const boxH = 685;

  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 12);
  ctx.fillStyle = '#FAF0D7';
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const startLabel = lang === 'mr' ? 'प्रारंभ स्थळ' : 'Starting Point';
  const destLabel = lang === 'mr' ? 'गंतव्य स्थळ' : 'Destination';
  const startVal =
    lang === 'mr'
      ? 'श्री सिद्धिविनायक मंदिर, सेक्टर ५, ऐरोली'
      : 'Shri Siddhivinayak Mandir, Sector 5, Airoli';
  const destVal =
    lang === 'mr'
      ? 'श्री सिद्धिविनायक मंदिर, प्रभादेवी, दादर'
      : 'Shri Siddhivinayak Mandir, Prabhadevi, Dadar';

  const rows: Array<{ label: string; value: string; mono?: boolean }> = [
    {
      label: lang === 'mr' ? 'भक्ताचे पूर्ण नाव' : 'Participant Full Name',
      value: pass.participantName,
    },
    {
      label: lang === 'mr' ? 'नोंदणी क्रमांक  •  स्थिती' : 'Registration ID  •  Status',
      value: `${pass.registrationCode}   •   ${statusText}`,
      mono: true,
    },
    {
      label: lang === 'mr' ? 'पदयात्रा दिनांक  •  वेळ' : 'Event Date  •  Event Time',
      value: formattedSchedule
        ? `${formattedSchedule.dateText}  •  ${formattedSchedule.timeText}`
        : lang === 'mr'
          ? 'अधिकृत तारीख व वेळ लवकरच जाहीर होईल'
          : 'Official date and time to be announced soon',
    },
    {
      label: startLabel,
      value: startVal,
    },
    {
      label: destLabel,
      value: destVal,
    },
  ];

  ctx.textAlign = 'left';
  let cursorY = boxY + 54;
  rows.forEach((row, idx) => {
    if (idx > 0) {
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(boxX + 32, cursorY - 30);
      ctx.lineTo(boxX + boxW - 32, cursorY - 30);
      ctx.stroke();
    }
    ctx.fillStyle = '#9E3E00';
    ctx.font = 'bold 20px "Noto Sans Devanagari", "Inter", sans-serif';
    ctx.fillText(row.label, boxX + 36, cursorY);

    ctx.fillStyle = row.mono ? '#450609' : '#160B07';
    ctx.font = row.mono
      ? 'bold 30px "Courier New", monospace'
      : idx === 0
        ? 'bold 34px "Noto Sans Devanagari", "Inter", sans-serif'
        : '600 25px "Noto Sans Devanagari", "Inter", sans-serif';

    const wrapped = wrapTextLines(ctx, row.value, boxW - 72);
    wrapped.slice(0, 2).forEach((line, lineIdx) => {
      ctx.fillText(line, boxX + 36, cursorY + 38 + lineIdx * 34);
    });
    cursorY += wrapped.length > 1 ? 140 : 122;
  });

  // Footer benediction
  ctx.textAlign = 'center';
  ctx.fillStyle = '#450609';
  ctx.font = '600 22px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(
    lang === 'mr'
      ? 'श्रद्धा • भक्ती • सेवा • संकल्प   |   अपना फाउंडेशन, ऐरोली'
      : 'Faith • Devotion • Service • Commitment   |   Apna Foundation, Airoli',
    width / 2,
    height - 90
  );

  // Prominent TEST PASS watermark when record belongs to sandbox
  const isTest =
    pass.recordEnvironment === 'test' || pass.registrationCode.startsWith('TEST-');
  if (isTest) {
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(54, 54, width - 108, 46);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TEST PASS — NOT VALID FOR ENTRY', width / 2, 85);

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-Math.PI / 6);
    ctx.fillStyle = 'rgba(185, 28, 28, 0.22)';
    ctx.font = 'bold 52px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TEST PASS — NOT VALID FOR ENTRY', 0, -230);
    ctx.fillText('TEST PASS — NOT VALID FOR ENTRY', 0, 250);
    ctx.restore();
  }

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
  const isTest =
    pass.recordEnvironment === 'test' || pass.registrationCode.startsWith('TEST-');
  pdf.save(
    `${isTest ? 'TEST-' : ''}Padayatra-Pass-${pass.registrationCode}-${lang}.pdf`
  );
}
