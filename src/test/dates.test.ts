import { describe, expect, it } from 'vitest';
import { formatCalendarDay, formatDuration, formatGregorianDate, formatHijriDate, formatTime } from '../lib/dates';

const date = new Date(2026, 11, 1, 12);

describe('dates', () => {
  it('formats the Gregorian date with a capital letter', () => {
    expect(formatGregorianDate(date, 'fr')).toBe('Mardi 1 décembre 2026');
    expect(formatGregorianDate(date, 'en')).toBe('Tuesday, 1 December 2026');
  });

  it('formats the Hijri date from the Umm al-Qura calendar, without era marker', () => {
    const fr = formatHijriDate(date, 'fr');
    expect(fr).toMatch(/1448$/);
    expect(fr.startsWith('21 ')).toBe(true);
    expect(formatHijriDate(date, 'ar')).toMatch(/^21 .+ 1448$/);
  });

  it('applies the Hijri day offset', () => {
    expect(formatHijriDate(date, 'fr', 1).startsWith('22 ')).toBe(true);
  });

  it('formats times per language', () => {
    expect(formatTime(6, 5, 'fr')).toBe('06 h 05');
    expect(formatTime(6, 5, 'en')).toBe('06:05');
  });

  it('formats durations per language', () => {
    expect(formatDuration(72, 'fr')).toBe('1 h 12');
    expect(formatDuration(45, 'fr')).toBe('45 min');
    expect(formatDuration(72, 'en')).toBe('1 h 12 min');
  });

  it('formats a calendar day independently of the device time zone', () => {
    const original = process.env.TZ;
    for (const tz of ['Pacific/Auckland', 'America/Los_Angeles']) {
      process.env.TZ = tz;
      expect(formatCalendarDay('2026-12-01', 'fr')).toBe('Mardi 1 décembre 2026');
    }
    process.env.TZ = original;
  });
});
