import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab as AdhanMadhab, PrayerTimes, Qibla } from 'adhan';
import { PRAYER_IDS, type PrayerId } from '../../data/db';
import type { Language } from '../../i18n';
import type { MethodId, PrayerLocation, PrayerSettings } from './prayerSettings';

/**
 * Prayer times are calculated on the device with the adhan library (MIT).
 * Nothing is sent anywhere. Times are computed for the city's own time zone,
 * so they stay right even when the device is set to another time zone.
 */
export interface DayTimes {
  date: string; // YYYY-MM-DD in the location's time zone
  sunrise: Date;
  prayers: Record<PrayerId, Date>;
}

/** Calendar date (YYYY-MM-DD) of an instant in a given time zone. */
export function dateInZone(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y!, m! - 1, d! + days));
  return date.toISOString().slice(0, 10);
}

export function calculationParameters(settings: PrayerSettings, coordinates: Coordinates) {
  const params =
    settings.method === 'Other'
      ? (() => {
          const p = CalculationMethod.Other();
          p.fajrAngle = settings.customAngles.fajr;
          p.ishaAngle = settings.customAngles.isha;
          return p;
        })()
      : CalculationMethod[settings.method as Exclude<MethodId, 'Other'>]();
  params.madhab = settings.madhab === 'hanafi' ? AdhanMadhab.Hanafi : AdhanMadhab.Shafi;
  params.highLatitudeRule =
    settings.highLatitudeRule === 'recommended'
      ? HighLatitudeRule.recommended(coordinates)
      : {
          middleOfTheNight: HighLatitudeRule.MiddleOfTheNight,
          seventhOfTheNight: HighLatitudeRule.SeventhOfTheNight,
          twilightAngle: HighLatitudeRule.TwilightAngle
        }[settings.highLatitudeRule];
  params.adjustments = { ...params.adjustments, ...settings.adjustments };
  return params;
}

/** Describes a method's parameters (angles or interval), read from the library itself. */
export function methodParameters(method: Exclude<MethodId, 'Other'>) {
  const p = CalculationMethod[method]();
  return { fajrAngle: p.fajrAngle, ishaAngle: p.ishaAngle, ishaInterval: p.ishaInterval };
}

export function computeDay(settings: PrayerSettings & { location: PrayerLocation }, isoDate: string): DayTimes {
  const { lat, lon } = settings.location;
  const coordinates = new Coordinates(lat, lon);
  const [y, m, d] = isoDate.split('-').map(Number);
  // adhan reads the calendar day from the Date's local fields: build exactly that day.
  const times = new PrayerTimes(coordinates, new Date(y!, m! - 1, d!), calculationParameters(settings, coordinates));
  return {
    date: isoDate,
    sunrise: times.sunrise,
    prayers: { fajr: times.fajr, dhuhr: times.dhuhr, asr: times.asr, maghrib: times.maghrib, isha: times.isha }
  };
}

export interface NextPrayer {
  id: PrayerId;
  time: Date;
  minutesLeft: number;
  tomorrow: boolean;
}

/** The next prayer after `now` (after Isha: tomorrow's Fajr). */
export function nextPrayer(settings: PrayerSettings & { location: PrayerLocation }, now: Date): NextPrayer {
  const today = computeDay(settings, dateInZone(now, settings.location.timezone));
  const upcoming = PRAYER_IDS.find((id) => today.prayers[id].getTime() > now.getTime());
  const tomorrow = !upcoming;
  const time = upcoming ? today.prayers[upcoming] : computeDay(settings, addDays(today.date, 1)).prayers.fajr;
  return { id: upcoming ?? 'fajr', time, minutesLeft: Math.max(1, Math.ceil((time.getTime() - now.getTime()) / 60_000)), tomorrow };
}

/** Time of day in the location's time zone: "06 h 52" in French, "06:52" otherwise. */
export function formatPrayerTime(instant: Date, timeZone: string, language: Language): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(instant);
  const hh = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const mm = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return language === 'fr' ? `${hh} h ${mm}` : `${hh}:${mm}`;
}

/** Direction of the Kaaba, in degrees clockwise from true north. */
export function qiblaBearing(location: Pick<PrayerLocation, 'lat' | 'lon'>): number {
  return Qibla(new Coordinates(location.lat, location.lon));
}

export function locationName(location: PrayerLocation, language: Language): string {
  if (language === 'fr' && location.nameFr) return location.nameFr;
  if (language === 'ar' && location.nameAr) return location.nameAr;
  return location.name;
}
