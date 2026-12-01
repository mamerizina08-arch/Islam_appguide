/**
 * Calendar-day helpers. Days are plain "YYYY-MM-DD" strings in the device's
 * time zone, which is what "today" means for challenges, goals and journal.
 * (Prayer days use the prayer city's time zone instead: see features/prayers.)
 */
export const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function dayInZone(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function todayIso(now = new Date()): string {
  return dayInZone(now, deviceTimeZone());
}

const toUtc = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
};

export function addDays(iso: string, days: number): string {
  return new Date(toUtc(iso) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (to − from). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekday(iso: string): number {
  return new Date(toUtc(iso)).getUTCDay();
}

/** First day of the week containing `iso`, for a week starting on `weekStartsOn` (0 Sun, 1 Mon, 6 Sat). */
export function weekStart(iso: string, weekStartsOn: number): string {
  const offset = (weekday(iso) - weekStartsOn + 7) % 7;
  return addDays(iso, -offset);
}

export function isValidDay(value: unknown): value is string {
  return typeof value === 'string' && DAY_PATTERN.test(value) && !Number.isNaN(toUtc(value)) && new Date(toUtc(value)).toISOString().slice(0, 10) === value;
}
