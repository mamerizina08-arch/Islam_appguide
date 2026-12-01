import { useLiveQuery } from 'dexie-react-hooks';
import { db, type UserSettings } from './db';
import { saveRecord } from './repository';
import { readPreference, writePreference } from '../lib/preferences';
import { DEFAULT_PRAYER_SETTINGS, type PrayerSettings } from '../features/prayers/prayerSettings';

export type Settings = Omit<UserSettings, 'createdAt' | 'updatedAt' | 'deletedAt' | 'prayer' | 'weekStartsOn'> & {
  prayer: PrayerSettings;
  weekStartsOn: number;
};

export const WEEK_START_OPTIONS = [1, 0, 6] as const;

export const DEFAULT_SETTINGS: Settings = {
  id: 'user',
  firstName: '',
  prayer: DEFAULT_PRAYER_SETTINGS,
  weekStartsOn: 1
};

/** Stored settings completed with defaults, field by field (older records lack newer fields). */
export async function getSettings(): Promise<Settings> {
  const stored = await db.settings.get('user');
  if (!stored || stored.deletedAt) return DEFAULT_SETTINGS;
  const prayer = stored.prayer ?? DEFAULT_PRAYER_SETTINGS;
  return {
    id: 'user',
    firstName: stored.firstName ?? '',
    weekStartsOn: (WEEK_START_OPTIONS as readonly number[]).includes(stored.weekStartsOn ?? -1) ? (stored.weekStartsOn as number) : 1,
    prayer: {
      ...DEFAULT_PRAYER_SETTINGS,
      ...prayer,
      customAngles: { ...DEFAULT_PRAYER_SETTINGS.customAngles, ...prayer.customAngles },
      adjustments: { ...DEFAULT_PRAYER_SETTINGS.adjustments, ...prayer.adjustments }
    }
  };
}

/** Read and write happen in one transaction, so the change is committed as quickly as possible. */
export async function updateSettings(changes: Partial<Omit<Settings, 'id'>>) {
  return db.transaction('rw', db.settings, async () => {
    const current = await getSettings();
    return saveRecord<UserSettings>('settings', { ...current, ...changes, id: 'user' });
  });
}

export function useSettings() {
  return useLiveQuery(getSettings);
}

/**
 * Step 2 kept the first name in simple browser storage. It now belongs with the
 * user's data (exported, and synchronised later): move it once, then remove the old copy.
 */
export async function migrateLegacyPreferences() {
  const legacyName = readPreference('firstName');
  if (legacyName === null) return;
  const existing = await db.settings.get('user');
  if (!existing) await updateSettings({ firstName: legacyName.slice(0, 40) });
  writePreference('firstName', '');
}

export async function updatePrayerSettings(changes: Partial<PrayerSettings>) {
  return db.transaction('rw', db.settings, async () => {
    const current = await getSettings();
    return updateSettings({ prayer: { ...current.prayer, ...changes } });
  });
}
