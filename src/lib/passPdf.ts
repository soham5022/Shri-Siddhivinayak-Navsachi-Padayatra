import { jsPDF } from 'jspdf';
import type { SupportedLanguage } from '../types/padayatra';
import type { DigitalPassPayload } from '../types/database';
import { CENTRAL_ASSETS } from '../config/assets';
import {
  formatEventDateDisplay,
  formatRegistrationDateDisplay,
  toDevanagariNumeral,
} from './dateUtils';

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

function drawEditionCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  editionNumber: number,
  lang: SupportedLanguage
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#650E1B';
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius - 10, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 40px "Noto Serif Devanagari", "Cormorant Garamond", serif';
  ctx.fillText(
    lang === 'mr' ? toDevanagariNumeral(editionNumber) : String(editionNumber),
    cx,
    cy + 6
  );

  ctx.fillStyle = '#FFF5DF';
  ctx.font = 'bold 14px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(lang === 'mr' ? 'वर्ष २१ वे' : '21st Edition', cx, cy + 32);
  ctx.restore();
}

export async function renderPassCanvas(
  pass: PassForPdf,
  lang: SupportedLanguage
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const width = 1240;
  const height = 1754; // A5 portrait scale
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

  // Top Royal Maroon Header Sanctum
  ctx.fillStyle = '#450609';
  ctx.fillRect(54, 54, width - 108, 300);

  // Sacred Saffron accent divider line
  ctx.fillStyle = '#F58220';
  ctx.fillRect(54, 350, width - 108, 7);

  // Restrained Small Circular Bappa Portrait inside Left Header Frame
  try {
    const heroImg = await loadImage(CENTRAL_ASSETS.heroSiddhivinayak);
    const thumbSize = 136;
    const thumbX = 92;
    const thumbY = 148;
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

  // Right 21st Edition Emblem inside Header
  const editionNumber = pass.editionNumber ?? 21;
  drawEditionCrest(ctx, width - 160, 216, 68, editionNumber, lang);

  // Centered Header Lockup
  ctx.fillStyle = '#D4AF37';
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('॥ श्री गणेशाय नमः ॥', width / 2, 108);

  ctx.fillStyle = '#F58220';
  ctx.font = '600 22px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    lang === 'mr' ? pass.organizerNameMr : pass.organizerNameEn,
    width / 2,
    150
  );

  ctx.fillStyle = '#FFF5DF';
  ctx.font = 'bold 38px "Noto Serif Devanagari", "Cormorant Garamond", serif';
  ctx.fillText(
    lang === 'mr' ? pass.eventTitleMr : pass.eventTitleEn,
    width / 2,
    206
  );

  drawRoundedRect(ctx, width / 2 - 305, 246, 610, 50, 25);
  ctx.fillStyle = '#650E1B';
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFF5DF';
  ctx.font = 'bold 21px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(
    lang === 'mr'
      ? '२१ वे पर्व — २०२७  •  नोंदणी पावती (ऐच्छिक)'
      : '21st Edition — 2027  •  Registration Receipt (Optional)',
    width / 2,
    279
  );

  // Prominent Optional / Not-Compulsory Acknowledgment Banner (Zero QR, Zero PIN)
  const noticeX = 96;
  const noticeY = 390;
  const noticeW = width - 192;
  const noticeH = 128;

  drawRoundedRect(ctx, noticeX, noticeY, noticeW, noticeH, 10);
  ctx.fillStyle = '#FFF8ED';
  ctx.fill();
  ctx.strokeStyle = '#F58220';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const noticeText =
    lang === 'mr'
      ? 'पदयात्रेच्या दिवशी नोंदणी यादीमध्ये आपले नाव तपासून स्वयंसेवकांकडून बॅज प्राप्त करावा. नोंदणी पावती सोबत आणणे बंधनकारक नाही.'
      : 'On Padayatra day, verify your name in the registration list to collect your badge from volunteers. Carrying this registration receipt is not compulsory.';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#450609';
  ctx.font = '600 22px "Noto Sans Devanagari", "Inter", sans-serif';
  const noticeLines = wrapTextLines(ctx, noticeText, noticeW - 72);
  noticeLines.slice(0, 3).forEach((line, idx) => {
    const startY = noticeLines.length > 2 ? noticeY + 38 : noticeLines.length > 1 ? noticeY + 52 : noticeY + 72;
    ctx.fillText(line, width / 2, startY + idx * 32);
  });

  // Structured Compact Participant Credential Ledger (Full Height Balanced Composition)
  const formattedSchedule =
    pass.dateConfirmed && pass.eventDate
      ? formatEventDateDisplay(pass.eventDate, lang, 'Asia/Kolkata')
      : null;
  const regDateText =
    formatRegistrationDateDisplay(pass.issuedAt, lang, 'Asia/Kolkata') ??
    (lang === 'mr' ? 'नोंदणी पूर्ण' : 'Registered');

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
  const boxY = 550;
  const boxW = width - 192;
  const boxH = 730;

  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 12);
  ctx.fillStyle = '#FAF0D7';
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const startVal =
    lang === 'mr'
      ? 'श्री सिद्धिविनायक मंदिर, सेक्टर ५, ऐरोली'
      : 'Shri Siddhivinayak Mandir, Sector 5, Airoli';

  const rows: Array<{ label: string; value: string; mono?: boolean; highlight?: boolean }> = [
    {
      label: lang === 'mr' ? 'भक्ताचे पूर्ण नाव' : 'Participant Full Name',
      value: pass.participantName,
      highlight: true,
    },
    {
      label: lang === 'mr' ? 'नोंदणी क्रमांक  •  स्थिती' : 'Registration ID  •  Status',
      value: `${pass.registrationCode}   •   ${statusText}`,
      mono: true,
    },
    {
      label: lang === 'mr' ? 'नोंदणी दिनांक' : 'Registration Date',
      value: regDateText,
    },
    {
      label: lang === 'mr' ? 'अधिकृत पदयात्रा दिनांक व वेळ' : 'Approved Event Date & Time',
      value: formattedSchedule
        ? `${formattedSchedule.dateText}  •  ${formattedSchedule.timeText}`
        : lang === 'mr'
          ? 'अधिकृत तारीख व वेळ लवकरच जाहीर होईल'
          : 'Official date and time to be announced soon',
    },
    {
      label: lang === 'mr' ? 'प्रारंभ स्थळ' : 'Starting Location',
      value: startVal,
    },
  ];

  ctx.textAlign = 'left';
  let cursorY = boxY + 60;
  rows.forEach((row, idx) => {
    if (idx > 0) {
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(boxX + 32, cursorY - 34);
      ctx.lineTo(boxX + boxW - 32, cursorY - 34);
      ctx.stroke();
    }
    ctx.fillStyle = '#9E3E00';
    ctx.font = 'bold 21px "Noto Sans Devanagari", "Inter", sans-serif';
    ctx.fillText(row.label, boxX + 36, cursorY);

    ctx.fillStyle = row.mono || row.highlight ? '#450609' : '#160B07';
    ctx.font = row.mono
      ? 'bold 31px "Courier New", monospace'
      : row.highlight
        ? 'bold 38px "Noto Sans Devanagari", "Inter", sans-serif'
        : '600 26px "Noto Sans Devanagari", "Inter", sans-serif';

    const wrapped = wrapTextLines(ctx, row.value, boxW - 72);
    wrapped.slice(0, 2).forEach((line, lineIdx) => {
      ctx.fillText(line, boxX + 36, cursorY + 42 + lineIdx * 36);
    });
    cursorY += wrapped.length > 1 ? 156 : 138;
  });

  // Devotional Thank-You Sanctuary Band
  const tyX = 96;
  const tyY = 1316;
  const tyW = width - 192;
  const tyH = 276;

  drawRoundedRect(ctx, tyX, tyY, tyW, tyH, 12);
  ctx.fillStyle = '#450609';
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 26px "Noto Sans Devanagari", "Cormorant Garamond", serif';
  ctx.fillText(
    lang === 'mr' ? '॥ गणपती बाप्पा मोरया ॥' : '॥ Ganpati Bappa Morya ॥',
    width / 2,
    tyY + 54
  );

  const thankYouMsg =
    lang === 'mr'
      ? 'अपना फाउंडेशन, ऐरोली आयोजित श्री सिद्धिविनायक नवसाची पदयात्रेत आपल्या सहभागाबद्दल मनःपूर्वक धन्यवाद! बाप्पांच्या कृपाशीर्वादाने आपला हा भक्तिमय प्रवास सुखकर व मंगलमय होवो.'
      : 'Thank you for registering with Apna Foundation, Airoli for the Shri Siddhivinayak Navsachi Padayatra! May Lord Siddhivinayak bless your sacred pilgrimage with peace, faith, and joy.';

  ctx.fillStyle = '#FFF5DF';
  ctx.font = '500 22px "Noto Sans Devanagari", "Inter", sans-serif';
  const tyLines = wrapTextLines(ctx, thankYouMsg, tyW - 96);
  tyLines.slice(0, 4).forEach((line, idx) => {
    ctx.fillText(line, width / 2, tyY + 106 + idx * 36);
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
    height - 88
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
    ctx.fillText('TEST PASS — NOT VALID FOR ENTRY', 0, -220);
    ctx.fillText('TEST PASS — NOT VALID FOR ENTRY', 0, 220);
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
    `${isTest ? 'TEST-' : ''}Padayatra-Registration-Receipt-${pass.registrationCode}-${lang}.pdf`
  );
}
