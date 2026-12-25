import type { SupportedLanguage } from '../types/padayatra';

export interface FormattedEventDate {
  dateText: string;
  timeText: string;
  combinedText: string;
}

const DEFAULT_TIMEZONE = 'Asia/Kolkata';

const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function toDevanagariNumeral(value: number | string): string {
  return String(value).replace(/[0-9]/g, (d) => DEVANAGARI_DIGITS[Number(d)] ?? d);
}

function getZonedClock(date: Date, timeZone: string): { hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    hour: 'numeric',
    minute: 'numeric',
  }).formatToParts(date);

  const hourPart = Number(parts.find((p) => p.type === 'hour')?.value ?? '18');
  const minutePart = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  return {
    hour: hourPart === 24 ? 0 : hourPart,
    minute: minutePart,
  };
}

function formatMarathiOnwardsTime(hour: number, minute: number): string {
  let period = 'सकाळी';
  if (hour >= 12 && hour < 16) period = 'दुपारी';
  else if (hour >= 16 && hour < 20) period = 'सायंकाळी';
  else if (hour >= 20 || hour < 4) period = 'रात्री';

  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const hourStr = toDevanagariNumeral(hour12);
  if (minute === 0) {
    return `${period} ${hourStr} वाजल्यापासून`;
  }
  const minStr = toDevanagariNumeral(String(minute).padStart(2, '0'));
  return `${period} ${hourStr}:${minStr} वाजल्यापासून`;
}

function formatEnglishOnwardsTime(hour: number, minute: number): string {
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const minStr = String(minute).padStart(2, '0');
  return `${hour12}:${minStr} ${suffix} onwards`;
}

/**
 * Formats an approved ISO timestamp cleanly for public & digital pass displays
 * using Asia/Kolkata internally without exposing technical timezone identifiers.
 */
export function formatEventDateDisplay(
  iso: string | null | undefined,
  lang: SupportedLanguage,
  timezone = DEFAULT_TIMEZONE
): FormattedEventDate | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;

  const tz = timezone || DEFAULT_TIMEZONE;
  const { hour, minute } = getZonedClock(parsed, tz);

  if (lang === 'mr') {
    const weekday = new Intl.DateTimeFormat('mr-IN', { weekday: 'long', timeZone: tz }).format(parsed);
    const day = new Intl.DateTimeFormat('mr-IN', { day: 'numeric', timeZone: tz }).format(parsed);
    const month = new Intl.DateTimeFormat('mr-IN', { month: 'long', timeZone: tz }).format(parsed);
    const year = new Intl.DateTimeFormat('mr-IN', { year: 'numeric', timeZone: tz }).format(parsed);
    const dateText = toDevanagariNumeral(`${weekday}, ${day} ${month} ${year}`);
    const timeText = formatMarathiOnwardsTime(hour, minute);
    return {
      dateText,
      timeText,
      combinedText: `${dateText} • ${timeText}`,
    };
  }

  const weekday = new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: tz }).format(parsed);
  const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', timeZone: tz }).format(parsed);
  const month = new Intl.DateTimeFormat('en-IN', { month: 'long', timeZone: tz }).format(parsed);
  const year = new Intl.DateTimeFormat('en-IN', { year: 'numeric', timeZone: tz }).format(parsed);
  const dateText = `${weekday}, ${day} ${month} ${year}`;
  const timeText = formatEnglishOnwardsTime(hour, minute);

  return {
    dateText,
    timeText,
    combinedText: `${dateText} • ${timeText}`,
  };
}

/**
 * Formats registration creation timestamps cleanly for confirmation slips in Asia/Kolkata
 * without exposing technical timezone strings.
 */
export function formatRegistrationDateDisplay(
  iso: string | null | undefined,
  lang: SupportedLanguage,
  timezone = DEFAULT_TIMEZONE
): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  const tz = timezone || DEFAULT_TIMEZONE;

  if (lang === 'mr') {
    const formatted = new Intl.DateTimeFormat('mr-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: tz,
    }).format(parsed);
    return toDevanagariNumeral(formatted);
  }

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: tz,
  }).format(parsed);
}
