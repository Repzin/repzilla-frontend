export const TIME_ZONE = 'Asia/Colombo';

declare const INSTANT_BRAND: unique symbol;
declare const PLAIN_DATE_BRAND: unique symbol;

export type Instant = string & { readonly [INSTANT_BRAND]: true };
export type PlainDate = string & { readonly [PLAIN_DATE_BRAND]: true };

const INSTANT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/;
const PLAIN_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const datePartsFormatter = new Intl.DateTimeFormat('en-LK', {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const timePartsFormatter = new Intl.DateTimeFormat('en-LK', {
  timeZone: TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

const relativeFormatter = new Intl.RelativeTimeFormat('en-LK', { numeric: 'auto' });

const colomboPartsFormatter = new Intl.DateTimeFormat('en-LK', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function asInstant(value: string): Instant {
  if (!INSTANT_RE.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error(`Invalid Instant: "${value}"`);
  }
  return value as Instant;
}

export function asPlainDate(value: string): PlainDate {
  const match = PLAIN_DATE_RE.exec(value);
  if (!match) {
    throw new Error(`Invalid PlainDate: "${value}"`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar PlainDate: "${value}"`);
  }
  return value as PlainDate;
}

export function formatDate(instant: Instant): string {
  const parts = datePartsFormatter.formatToParts(new Date(instant));
  const day = parts.find((p) => p.type === 'day')?.value ?? '';
  const month = parts.find((p) => p.type === 'month')?.value ?? '';
  const year = parts.find((p) => p.type === 'year')?.value ?? '';
  return `${day} ${month} ${year}`;
}

export function formatDateTime(instant: Instant): string {
  const date = new Date(instant);
  return `${formatDate(instant)}, ${timePartsFormatter.format(date)}`;
}

export function formatRelative(instant: Instant, now: Instant | Date = new Date()): string {
  const targetMs = Date.parse(instant);
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  const diffSeconds = Math.round((targetMs - nowMs) / 1000);
  const absSeconds = Math.abs(diffSeconds);

  if (absSeconds < 60) return relativeFormatter.format(diffSeconds, 'second');
  const diffMinutes = Math.round(diffSeconds / 60);
  if (Math.abs(diffMinutes) < 60) return relativeFormatter.format(diffMinutes, 'minute');
  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) return relativeFormatter.format(diffHours, 'hour');
  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) return relativeFormatter.format(diffDays, 'day');
  const diffMonths = Math.round(diffDays / 30);
  if (Math.abs(diffMonths) < 12) return relativeFormatter.format(diffMonths, 'month');
  const diffYears = Math.round(diffDays / 365);
  return relativeFormatter.format(diffYears, 'year');
}

export function todayInColombo(): PlainDate {
  const parts = colomboPartsFormatter.formatToParts(new Date());
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  if (!year || !month || !day) {
    throw new Error('Failed to format Colombo date parts');
  }
  return asPlainDate(`${year}-${month}-${day}`);
}
