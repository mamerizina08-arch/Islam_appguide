import { useEffect, useState } from 'react';
import { useSettings } from '../../data/settings';
import { computeDay, dateInZone, nextPrayer, type DayTimes, type NextPrayer } from './prayerTimes';
import type { PrayerLocation, PrayerSettings } from './prayerSettings';

/** Current time, refreshed at the start of every minute (for countdowns). */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        setNow(new Date());
        schedule();
      }, 60_000 - (Date.now() % 60_000) + 50);
    };
    schedule();
    const onVisible = () => document.visibilityState === 'visible' && setNow(new Date());
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
  return now;
}

export type PrayerDay =
  | { status: 'loading' }
  | { status: 'noLocation'; settings: PrayerSettings }
  | { status: 'ready'; settings: PrayerSettings & { location: PrayerLocation }; today: DayTimes; next: NextPrayer; now: Date }
  | { status: 'error'; settings: PrayerSettings };

export function usePrayerDay(): PrayerDay {
  const settings = useSettings();
  const now = useNow();
  if (!settings) return { status: 'loading' };
  const prayer = settings.prayer;
  if (!prayer.location) return { status: 'noLocation', settings: prayer };
  const located = prayer as PrayerSettings & { location: PrayerLocation };
  try {
    const today = computeDay(located, dateInZone(now, located.location.timezone));
    return { status: 'ready', settings: located, today, next: nextPrayer(located, now), now };
  } catch {
    return { status: 'error', settings: prayer };
  }
}
