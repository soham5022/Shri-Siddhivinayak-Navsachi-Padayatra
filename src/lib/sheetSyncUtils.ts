/**
 * Shared Pure Google Sheets Sanitization, Formatting & Retry Helpers
 * Tested directly via Vitest and shared symmetrically with Deno Edge Workers.
 */

export function sanitizeSheetCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const cleaned = String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (!cleaned) return '';
  // Guard against CSV/Spreadsheet formula injection even if re-evaluated outside RAW mode
  if (/^[=+\-@\t\r]/.test(cleaned)) {
    return `'${cleaned}`;
  }
  return cleaned;
}

export function formatPhoneAsSheetText(phone: string | null | undefined): string {
  if (!phone) return '';
  const cleaned = phone.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return '';
  // Always keep raw digits/country prefix prefixed or strictly RAW-stored string so formatting never drops + / 0
  return cleaned.startsWith('+') ? `'${cleaned}` : cleaned;
}

export function formatTimestampIst(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(d);
}

export function computeExponentialBackoffSeconds(attemptCount: number): number {
  const safeAttempt = Math.max(1, Math.min(10, Math.floor(attemptCount)));
  return Math.min(3600, 30 * 2 ** (safeAttempt - 1));
}

export function sanitizeSyncErrorMessage(raw: unknown): string {
  const msg = raw instanceof Error ? raw.message : String(raw ?? 'SYNC_ERROR');
  // Scrub mobile numbers, emails, and verbose JSON bodies before storing in database/logs
  return msg
    .replace(/\b[6-9]\d{9}\b/g, '[PHONE_REDACTED]')
    .replace(/\b[\w.+-]+@[\w.-]+\.\w+\b/g, '[EMAIL_REDACTED]')
    .slice(0, 220);
}

export function extractSpreadsheetId(input: string | null | undefined): string {
  const raw = (input ?? '').trim();
  if (!raw) return '';
  const urlMatch = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch?.[1]) return urlMatch[1];
  return raw;
}
