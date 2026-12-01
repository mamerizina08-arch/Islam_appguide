import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { addDays, computeDay, dateInZone, formatPrayerTime, methodParameters, nextPrayer, qiblaBearing } from '../features/prayers/prayerTimes';
import { DEFAULT_PRAYER_SETTINGS, validatePrayerSettings, type PrayerSettings } from '../features/prayers/prayerSettings';
import { CITIES_VERSION, nearestCity, normalizeSearch, parseCities, searchCities } from '../features/prayers/cities';
import { getPrayersDone, setPrayerDone } from '../data/prayerLogs';
import { createBackup, parseBackup } from '../data/backup';
import { updatePrayerSettings } from '../data/settings';
import { CITIES_FIXTURE, PARIS } from './fixtures';

const paris = { ...DEFAULT_PRAYER_SETTINGS, location: PARIS } as PrayerSettings & { location: typeof PARIS };
const times = (s: typeof paris, date: string) => {
  const day = computeDay(s, date);
  return Object.fromEntries(Object.entries(day.prayers).map(([id, t]) => [id, formatPrayerTime(t, s.location.timezone, 'en')]));
};

const originalTz = process.env.TZ;
afterEach(() => {
  process.env.TZ = originalTz;
});

describe('prayer times (calculated by the adhan library)', () => {
  // Reference values produced by adhan 4.4.6 for Paris, 1 December 2026, Muslim World League.
  it('matches the library for Paris with the Muslim World League method', () => {
    expect(times(paris, '2026-12-01')).toEqual({ fajr: '06:29', dhuhr: '12:41', asr: '14:37', maghrib: '16:56', isha: '18:44' });
    expect(formatPrayerTime(computeDay(paris, '2026-12-01').sunrise, 'Europe/Paris', 'en')).toBe('08:23');
  });

  it('gives the same times whatever time zone the device is set to', () => {
    const reference = times(paris, '2026-12-01');
    for (const tz of ['America/New_York', 'Asia/Tokyo', 'Pacific/Auckland', 'UTC']) {
      process.env.TZ = tz;
      expect(times(paris, '2026-12-01'), tz).toEqual(reference);
    }
  });

  it('applies the Hanafi opinion for Asr (later time)', () => {
    const shafi = computeDay(paris, '2026-12-01').prayers.asr.getTime();
    const hanafi = computeDay({ ...paris, madhab: 'hanafi' }, '2026-12-01').prayers.asr.getTime();
    expect(hanafi).toBeGreaterThan(shafi);
  });

  it('applies manual adjustments in minutes', () => {
    const base = computeDay(paris, '2026-12-01').prayers.isha.getTime();
    const adjusted = computeDay({ ...paris, adjustments: { ...paris.adjustments, isha: 5 } }, '2026-12-01').prayers.isha.getTime();
    expect(adjusted - base).toBe(5 * 60_000);
  });

  it('uses custom angles with the "Other" method', () => {
    const standard = computeDay(paris, '2026-12-01').prayers.fajr.getTime();
    const custom = computeDay({ ...paris, method: 'Other', customAngles: { fajr: 12, isha: 12 } }, '2026-12-01').prayers.fajr.getTime();
    expect(custom).toBeGreaterThan(standard); // a smaller angle gives a later Fajr
  });

  it('reads method parameters from the library (Umm al-Qura: Isha 90 min after Maghrib)', () => {
    expect(methodParameters('UmmAlQura').ishaInterval).toBe(90);
    expect(methodParameters('MuslimWorldLeague')).toMatchObject({ fajrAngle: 18, ishaAngle: 17 });
  });

  it('finds the next prayer, and tomorrow’s Fajr after Isha', () => {
    const afternoon = nextPrayer(paris, new Date('2026-12-01T12:00:00Z')); // 13:00 in Paris
    expect(afternoon).toMatchObject({ id: 'asr', tomorrow: false });
    const night = nextPrayer(paris, new Date('2026-12-01T21:00:00Z')); // 22:00 in Paris
    expect(night).toMatchObject({ id: 'fajr', tomorrow: true });
    expect(dateInZone(night.time, 'Europe/Paris')).toBe('2026-12-02');
  });

  it('works out the calendar day in the city’s time zone', () => {
    const instant = new Date('2026-12-01T23:30:00Z');
    expect(dateInZone(instant, 'Europe/Paris')).toBe('2026-12-02');
    expect(dateInZone(instant, 'America/New_York')).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('formats times in French with "h"', () => {
    expect(formatPrayerTime(new Date('2026-12-01T05:29:00Z'), 'Europe/Paris', 'fr')).toBe('06 h 29');
  });

  it('computes the Qibla bearing (Paris ≈ 119°)', () => {
    expect(Math.round(qiblaBearing(PARIS))).toBe(119);
  });
});

describe('offline city search', () => {
  const { cities } = parseCities(CITIES_FIXTURE as never);

  it('finds cities by French and Arabic names, ignoring accents and case', () => {
    expect(searchCities(cities, 'londres')[0]?.name).toBe('London');
    expect(searchCities(cities, 'le caire')[0]?.name).toBe('Cairo');
    expect(searchCities(cities, 'القاهرة')[0]?.name).toBe('Cairo');
    expect(searchCities(cities, 'evian')[0]?.name).toBe('Évian-les-Bains');
    expect(searchCities(cities, 'ÉVIAN LES')[0]?.name).toBe('Évian-les-Bains');
  });

  it('needs at least two letters', () => {
    expect(searchCities(cities, 'p')).toEqual([]);
  });

  it('ranks names starting with the query first', () => {
    expect(searchCities(cities, 'lyo')[0]?.name).toBe('Lyon');
  });

  it('finds the nearest city to a position', () => {
    expect(nearestCity(cities, { lat: 48.86, lon: 2.35 })?.name).toBe('Paris');
  });

  it('normalises Arabic short vowels', () => {
    expect(normalizeSearch('القَاهِرَة')).toBe(normalizeSearch('القاهرة'));
  });

  it('ships a city list whose version matches the attribution shown in the app', () => {
    const file = JSON.parse(readFileSync(resolve(process.cwd(), 'public/data/cities.json'), 'utf8'));
    expect(file.dumpDate).toBe(CITIES_VERSION);
    expect(file.license).toContain('Creative Commons Attribution 4.0');
    expect(file.cities.length).toBeGreaterThan(50_000);
  });
});

describe('prayer tracking (two states: done / not ticked)', () => {
  it('saves ticks per day, in the canonical order', async () => {
    await setPrayerDone('2026-12-01', 'isha', true);
    await setPrayerDone('2026-12-01', 'fajr', true);
    expect(await getPrayersDone('2026-12-01')).toEqual(['fajr', 'isha']);
    await setPrayerDone('2026-12-01', 'isha', false);
    expect(await getPrayersDone('2026-12-01')).toEqual(['fajr']);
    expect(await getPrayersDone('2026-12-02')).toEqual([]);
  });
});

describe('prayer settings in backups', () => {
  it('exports and re-imports prayer settings', async () => {
    await updatePrayerSettings({ location: PARIS, madhab: 'hanafi' });
    const backup = await parseBackup(JSON.stringify(await createBackup()));
    expect(backup.tables.settings[0]?.prayer).toMatchObject({ madhab: 'hanafi', location: { name: 'Paris' } });
  });

  it('refuses invalid prayer settings', () => {
    expect(validatePrayerSettings({ ...DEFAULT_PRAYER_SETTINGS, location: { ...PARIS, timezone: 'Mars/Olympus' } })).toBe('prayer.location.timezone');
    expect(validatePrayerSettings({ ...DEFAULT_PRAYER_SETTINGS, method: 'Unknown' })).toBe('prayer.method');
    expect(validatePrayerSettings({ ...DEFAULT_PRAYER_SETTINGS, adjustments: { ...DEFAULT_PRAYER_SETTINGS.adjustments, fajr: 90 } })).toBe('prayer.adjustments');
    expect(validatePrayerSettings(DEFAULT_PRAYER_SETTINGS)).toBeNull();
  });
});
