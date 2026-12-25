import { jsPDF } from 'jspdf';
import type { AdminParticipantRow } from '../types/database';
import type { SupportedLanguage } from '../types/padayatra';
import { toDevanagariNumeral } from './dateUtils';

export interface BadgeRegisterRow {
  serialNo: number;
  participantId: string;
  fullName: string;
  mobileLast4: string;
  badgeDistributed: boolean;
  badgeDistributedAt: string | null;
}

export type AlphabetFilterValue = 'ALL' | 'A-G' | 'H-M' | 'N-S' | 'T-Z' | 'OTHER' | string;

export function extractLastFourDigits(mobile: string | null | undefined): string {
  const digits = (mobile ?? '').replace(/\D/g, '');
  if (!digits) return '----';
  return digits.slice(-4).padStart(4, '0');
}

function matchesAlphabetFilter(fullName: string, filter: AlphabetFilterValue): boolean {
  if (!filter || filter === 'ALL') return true;
  const trimmed = fullName.trim();
  if (!trimmed) return false;
  const firstChar = trimmed[0].toUpperCase();
  const isLatinAlpha = /^[A-Z]$/.test(firstChar);

  if (filter === 'OTHER') return !isLatinAlpha;
  if (filter === 'A-G') return isLatinAlpha && firstChar >= 'A' && firstChar <= 'G';
  if (filter === 'H-M') return isLatinAlpha && firstChar >= 'H' && firstChar <= 'M';
  if (filter === 'N-S') return isLatinAlpha && firstChar >= 'N' && firstChar <= 'S';
  if (filter === 'T-Z') return isLatinAlpha && firstChar >= 'T' && firstChar <= 'Z';
  return firstChar === filter.toUpperCase();
}

export function filterAlphabeticalBadgeParticipants(
  participants: AdminParticipantRow[],
  options: {
    alphabetFilter?: AlphabetFilterValue;
    searchQuery?: string;
    badgeStatusFilter?: 'all' | 'done' | 'pending';
  } = {}
): { rows: BadgeRegisterRow[]; totalRegistered: number } {
  const active = participants
    .filter((p) => p.status !== 'cancelled')
    .slice()
    .sort((a, b) => {
      const nameCmp = a.full_name
        .trim()
        .localeCompare(b.full_name.trim(), 'en', { sensitivity: 'base' });
      if (nameCmp !== 0) return nameCmp;
      return a.registration_code.localeCompare(b.registration_code);
    });

  const q = (options.searchQuery ?? '').trim().toLowerCase();
  const alphaFilter = options.alphabetFilter ?? 'ALL';
  const badgeFilter = options.badgeStatusFilter ?? 'all';

  const filtered = active.filter((p) => {
    if (!matchesAlphabetFilter(p.full_name, alphaFilter)) return false;
    const isDone = Boolean(p.badge_distributed_at);
    if (badgeFilter === 'done' && !isDone) return false;
    if (badgeFilter === 'pending' && isDone) return false;
    if (q) {
      const last4 = extractLastFourDigits(p.mobile_number);
      const matchesName = p.full_name.toLowerCase().includes(q);
      const matchesLast4 = last4.includes(q);
      if (!matchesName && !matchesLast4) return false;
    }
    return true;
  });

  const rows: BadgeRegisterRow[] = filtered.map((p, index) => ({
    serialNo: index + 1,
    participantId: p.id,
    fullName: p.full_name,
    mobileLast4: extractLastFourDigits(p.mobile_number),
    badgeDistributed: Boolean(p.badge_distributed_at),
    badgeDistributedAt: p.badge_distributed_at ?? null,
  }));

  return {
    rows,
    totalRegistered: active.length,
  };
}

export function paginateBadgeRows(
  rows: BadgeRegisterRow[],
  rowsPerPage = 26
): BadgeRegisterRow[][] {
  if (rows.length === 0) return [[]];
  const pages: BadgeRegisterRow[][] = [];
  for (let i = 0; i < rows.length; i += rowsPerPage) {
    pages.push(rows.slice(i, i + rowsPerPage));
  }
  return pages;
}

function truncateTextToFit(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  const clean = text.trim();
  if (!clean) return '';
  const measure = (val: string) =>
    typeof ctx.measureText === 'function' ? ctx.measureText(val).width : val.length * 14;
  if (measure(clean) <= maxWidth) return clean;
  let cut = clean;
  while (cut.length > 3 && measure(`${cut}…`) > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}

export function renderBadgeListPageCanvas(params: {
  pageRows: BadgeRegisterRow[];
  pageIndex: number;
  totalPages: number;
  totalRegistered: number;
  filteredCount: number;
  eventTitle: string;
  organizerName: string;
  editionLabel: string;
  alphabetLabel: string;
  lang: SupportedLanguage;
  printedAtLabel: string;
}): HTMLCanvasElement {
  const {
    pageRows,
    pageIndex,
    totalPages,
    totalRegistered,
    filteredCount,
    eventTitle,
    organizerName,
    editionLabel,
    alphabetLabel,
    lang,
    printedAtLabel,
  } = params;

  const width = 1240;
  const height = 1754; // A4 portrait scale (210mm x 297mm proportion)
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const isMr = lang === 'mr';

  // Crisp White print-ready paper background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Subtle Royal Maroon outer header frame
  ctx.fillStyle = '#450609';
  ctx.fillRect(48, 44, width - 96, 134);
  ctx.fillStyle = '#D4AF37';
  ctx.fillRect(48, 174, width - 96, 4);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 20px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(`${organizerName}  •  ${editionLabel}`, 76, 82);

  ctx.fillStyle = '#FFF5DF';
  ctx.font = 'bold 30px "Noto Serif Devanagari", "Cormorant Garamond", serif';
  ctx.fillText(truncateTextToFit(ctx, eventTitle, 780), 76, 122);

  ctx.fillStyle = '#FFF5DF';
  ctx.font = '600 19px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(
    isMr
      ? 'पारंपारिक बॅज वितरण नोंदवही (केवळ नाव पडताळणीसाठी — ओळखपत्र किंवा डिजिटल पास आवश्यक नाही)'
      : 'Physical Badge Distribution Register (Manual Name Verification — No Digital Pass Required)',
    76,
    156
  );

  // Right total badge counter inside header
  ctx.textAlign = 'right';
  ctx.fillStyle = '#F5D06F';
  ctx.font = 'bold 18px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(
    isMr ? 'एकूण नोंदणीकृत भक्त' : 'Total Registered Participants',
    width - 76,
    88
  );
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(
    isMr ? toDevanagariNumeral(totalRegistered) : String(totalRegistered),
    width - 76,
    132
  );
  ctx.fillStyle = '#FFF5DF';
  ctx.font = '500 16px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(
    isMr
      ? `यादी (${alphabetLabel}): ${toDevanagariNumeral(filteredCount)}`
      : `Filtered (${alphabetLabel}): ${filteredCount}`,
    width - 76,
    160
  );

  // Repeated Table Column Definitions
  const tableX = 48;
  const tableW = width - 96; // 1144
  const colSrW = 110;
  const colNameW = 634;
  const colMobW = 230;
  const colBadgeW = 170;

  const headerY = 200;
  const headerH = 54;

  ctx.fillStyle = '#F6EBDA';
  ctx.fillRect(tableX, headerY, tableW, headerH);
  ctx.strokeStyle = '#450609';
  ctx.lineWidth = 2;
  ctx.strokeRect(tableX, headerY, tableW, headerH);

  ctx.fillStyle = '#450609';
  ctx.font = 'bold 20px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isMr ? 'अ. क्र.' : 'Sr. No.', tableX + colSrW / 2, headerY + 34);
  ctx.textAlign = 'left';
  ctx.fillText(
    isMr ? 'भक्ताचे पूर्ण नाव (अकारविल्हे)' : 'Participant Name (Alphabetical)',
    tableX + colSrW + 18,
    headerY + 34
  );
  ctx.textAlign = 'center';
  ctx.fillText(
    isMr ? 'मोबाईल (शेवटचे ४)' : 'Mobile (Last 4)',
    tableX + colSrW + colNameW + colMobW / 2,
    headerY + 34
  );
  ctx.fillText(
    isMr ? 'बॅज वितरण' : 'Badge Given',
    tableX + colSrW + colNameW + colMobW + colBadgeW / 2,
    headerY + 34
  );

  // Vertical column dividers on header
  for (const xOffset of [colSrW, colSrW + colNameW, colSrW + colNameW + colMobW]) {
    ctx.beginPath();
    ctx.moveTo(tableX + xOffset, headerY);
    ctx.lineTo(tableX + xOffset, headerY + headerH);
    ctx.stroke();
  }

  // Rows
  const rowH = 52;
  let y = headerY + headerH;

  if (pageRows.length === 0) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(tableX, y, tableW, 88);
    ctx.strokeStyle = '#D6CFC7';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tableX, y, tableW, 88);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5C463B';
    ctx.font = '500 22px "Noto Sans Devanagari", "Inter", sans-serif';
    ctx.fillText(
      isMr ? 'निवडलेल्या अक्षरात कोणताही भक्त आढळला नाही.' : 'No participants match this alphabetical filter.',
      width / 2,
      y + 52
    );
  } else {
    pageRows.forEach((row, idx) => {
      if (idx % 2 === 1) {
        ctx.fillStyle = '#FAF8F4';
        ctx.fillRect(tableX, y, tableW, rowH);
      }
      ctx.strokeStyle = '#CFC6BC';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(tableX, y, tableW, rowH);

      for (const xOffset of [colSrW, colSrW + colNameW, colSrW + colNameW + colMobW]) {
        ctx.beginPath();
        ctx.moveTo(tableX + xOffset, y);
        ctx.lineTo(tableX + xOffset, y + rowH);
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#450609';
      ctx.font = 'bold 20px "Inter", sans-serif';
      ctx.fillText(String(row.serialNo), tableX + colSrW / 2, y + 33);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#160B07';
      ctx.font = '600 21px "Noto Sans Devanagari", "Inter", sans-serif';
      ctx.fillText(
        truncateTextToFit(ctx, row.fullName, colNameW - 32),
        tableX + colSrW + 18,
        y + 33
      );

      ctx.textAlign = 'center';
      ctx.fillStyle = '#302018';
      ctx.font = 'bold 20px "Courier New", monospace';
      ctx.fillText(
        `•••• ${row.mobileLast4}`,
        tableX + colSrW + colNameW + colMobW / 2,
        y + 33
      );

      // Printable physical square checkbox
      const cbSize = 26;
      const cbX = tableX + colSrW + colNameW + colMobW + (colBadgeW - cbSize) / 2;
      const cbY = y + (rowH - cbSize) / 2;
      ctx.strokeStyle = '#450609';
      ctx.lineWidth = 2;
      ctx.strokeRect(cbX, cbY, cbSize, cbSize);

      if (row.badgeDistributed) {
        ctx.fillStyle = '#065F46';
        ctx.font = 'bold 22px "Inter", sans-serif';
        ctx.fillText('✓', cbX + cbSize / 2, cbY + 21);
      }

      y += rowH;
    });
  }

  // Repeated Footer with Page Numbers
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, height - 88);
  ctx.lineTo(width - 48, height - 88);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#5C463B';
  ctx.font = '500 17px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(
    isMr
      ? `मुद्रण वेळ: ${printedAtLabel}  •  अधिकृत आयोजक प्रत`
      : `Printed: ${printedAtLabel}  •  Organizer Distribution Desk Copy`,
    48,
    height - 52
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#450609';
  ctx.font = 'bold 18px "Noto Sans Devanagari", "Inter", sans-serif';
  const pageNumLabel = isMr
    ? `पृष्ठ ${toDevanagariNumeral(pageIndex + 1)} / ${toDevanagariNumeral(totalPages)}`
    : `Page ${pageIndex + 1} of ${totalPages}`;
  ctx.fillText(pageNumLabel, width - 48, height - 52);

  return canvas;
}

export async function exportBadgeDistributionPdf(params: {
  rows: BadgeRegisterRow[];
  totalRegistered: number;
  eventTitle: string;
  organizerName: string;
  editionLabel: string;
  alphabetLabel: string;
  lang: SupportedLanguage;
  filePrefix: string;
}): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const pages = paginateBadgeRows(params.rows, 27);
  const totalPages = pages.length;
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const printedAtLabel = new Intl.DateTimeFormat(params.lang === 'mr' ? 'mr-IN' : 'en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(new Date());

  pages.forEach((pageRows, idx) => {
    if (idx > 0) pdf.addPage('a4', 'portrait');
    const canvas = renderBadgeListPageCanvas({
      pageRows,
      pageIndex: idx,
      totalPages,
      totalRegistered: params.totalRegistered,
      filteredCount: params.rows.length,
      eventTitle: params.eventTitle,
      organizerName: params.organizerName,
      editionLabel: params.editionLabel,
      alphabetLabel: params.alphabetLabel,
      lang: params.lang,
      printedAtLabel,
    });
    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
  });

  const dateSlug = new Date().toISOString().slice(0, 10);
  const safeAlpha = params.alphabetLabel.replace(/[^A-Za-z0-9-]/g, 'ALL');
  pdf.save(`${params.filePrefix}-badge-distribution-${safeAlpha}-${dateSlug}.pdf`);
}
