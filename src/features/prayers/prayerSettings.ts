import type { PrayerId } from '../../data/db';

/** Calculation methods offered by the adhan library (names of the bodies that define them). */
export const METHOD_IDS = [
  'MuslimWorldLeague',
  'Egyptian',
  'Karachi',
  'UmmAlQura',
  'Dubai',
  'MoonsightingCommittee',
  'NorthAmerica',
  'Kuwait',
  'Qatar',
  'Singapore',
  'Tehran',
  'Turkey',
  'Other'
] as const;
export type MethodId = (typeof METHOD_IDS)[number];

export const MADHABS = ['shafi', 'hanafi'] as const;
export type Madhab = (typeof MADHABS)[number];

export const HIGH_LATITUDE_RULES = ['recommended', 'middleOfTheNight', 'seventhOfTheNight', 'twilightAngle'] as const;
export type HighLatitudeRuleId = (typeof HIGH_LATITUDE_RULES)[number];

export interface PrayerLocation {
  /** Original GeoNames name, plus French and Arabic names when known. */
  name: string;
  nameFr: string;
  nameAr: string;
  country: string; // ISO 3166 code
  region: string;
  lat: number;
  lon: number;
  timezone: string; // IANA, e.g. Europe/Paris
  source: 'list' | 'gps';
}

export interface PrayerSettings {
  location: PrayerLocation | null;
  method: MethodId;
  /** Used only with the "Other" (custom angles) method. */
  customAngles: { fajr: number; isha: number };
  madhab: Madhab;
  highLatitudeRule: HighLatitudeRuleId;
  /** Manual adjustment in minutes, per prayer. */
  adjustments: Record<PrayerId, number>;
}

export const MAX_ADJUSTMENT = 30;

export const DEFAULT_PRAYER_SETTINGS: PrayerSettings = {
  location: null,
  method: 'MuslimWorldLeague',
  customAngles: { fajr: 18, isha: 17 },
  madhab: 'shafi',
  highLatitudeRule: 'recommended',
  adjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
};

const isNum = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const isStr = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;

function isValidTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** Strict check used when importing a backup. Returns the name of the first invalid field, or null. */
export function validatePrayerSettings(value: unknown): string | null {
  if (typeof value !== 'object' || value === null) return 'prayer';
  const s = value as Record<string, unknown>;
  if (!(METHOD_IDS as readonly unknown[]).includes(s.method)) return 'prayer.method';
  if (!(MADHABS as readonly unknown[]).includes(s.madhab)) return 'prayer.madhab';
  if (!(HIGH_LATITUDE_RULES as readonly unknown[]).includes(s.highLatitudeRule)) return 'prayer.highLatitudeRule';
  const angles = s.customAngles as Record<string, unknown> | undefined;
  if (!angles || !isNum(angles.fajr, 10, 25) || !isNum(angles.isha, 10, 25)) return 'prayer.customAngles';
  const adj = s.adjustments as Record<string, unknown> | undefined;
  if (!adj || !['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].every((p) => isNum(adj[p], -MAX_ADJUSTMENT, MAX_ADJUSTMENT) && Number.isInteger(adj[p]))) return 'prayer.adjustments';
  if (s.location !== null) {
    const l = s.location as Record<string, unknown> | undefined;
    if (!l || typeof l !== 'object') return 'prayer.location';
    if (!isStr(l.name, 200) || !isStr(l.nameFr, 200) || !isStr(l.nameAr, 200) || !isStr(l.region, 200)) return 'prayer.location.name';
    if (typeof l.country !== 'string' || !/^[A-Z]{2}$/.test(l.country)) return 'prayer.location.country';
    if (!isNum(l.lat, -90, 90) || !isNum(l.lon, -180, 180)) return 'prayer.location.coordinates';
    if (typeof l.timezone !== 'string' || !isValidTimeZone(l.timezone)) return 'prayer.location.timezone';
    if (l.source !== 'list' && l.source !== 'gps') return 'prayer.location.source';
  }
  return null;
}
