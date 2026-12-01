import type { Language } from '../i18n';
import { addDays } from './days';

/**
 * Hijri dates from the Umm al-Qura calendar built into the browser (Intl),
 * shifted by the user's adjustment (−2 … +2 days) to follow local moon sighting.
 * These are calculated dates: the actual start of a month can differ locally.
 */
export interface HijriParts {
  day: number;
  month: number;
  year: number;
}

const numeric = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
const cache = new Map<string, HijriParts>();

const noonUtc = (iso: string) => new Date(`${iso}T12:00:00Z`);

export function hijriParts(isoDay: string, offset = 0): HijriParts {
  const key = `${isoDay}:${offset}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const parts = numeric.formatToParts(noonUtc(addDays(isoDay, offset)));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const result = { day: get('day'), month: get('month'), year: get('year') };
  cache.set(key, result);
  return result;
}

const LOCALES: Record<Language, string> = { fr: 'fr-FR', en: 'en-GB', ar: 'ar' };

export function hijriMonthName(isoDay: string, language: Language, offset = 0): string {
  return new Intl.DateTimeFormat(`${LOCALES[language]}-u-ca-islamic-umalqura-nu-latn`, { month: 'long', timeZone: 'UTC' }).format(noonUtc(addDays(isoDay, offset)));
}

export const RAMADAN = 9;

export interface RamadanPeriod {
  year: number;
  /** Gregorian days of Ramadan, in order (index 0 = 1 Ramadan). */
  days: string[];
}

/** All the days of Ramadan of a given Hijri year, searched around a reference day. */
export function ramadanOf(year: number, around: string, offset = 0): RamadanPeriod {
  const days: string[] = [];
  for (let i = -400; i <= 400; i += 1) {
    const day = addDays(around, i);
    const h = hijriParts(day, offset);
    if (h.year === year && h.month === RAMADAN) days.push(day);
    else if (days.length > 0) break;
  }
  return { year, days };
}

/** The current Ramadan if we are in it, otherwise the next one. */
export function currentOrNextRamadan(today: string, offset = 0): RamadanPeriod {
  const h = hijriParts(today, offset);
  const year = h.month <= RAMADAN ? h.year : h.year + 1;
  return ramadanOf(year, today, offset);
}
