import { useLiveQuery } from 'dexie-react-hooks';
import { db, type UserSettings } from './db';
import { saveRecord } from './repository';
import { readPreference, writePreference } from '../lib/preferences';
import { DEFAULT_PRAYER_SETTINGS, type PrayerSettings } from '../features/prayers/prayerSettings';

export type Settings = Omit<UserSettings, 'createdAt' | 'updatedAt' | 'deletedAt' | 'prayer' | 'weekStartsOn' | 'hijriOffset' | 'quickAccess' | 'ramadanEnabled' | 'quranTranslation'> & {
  prayer: PrayerSettings;
  weekStartsOn: number;
  hijriOffset: number;
  quickAccess: string[];
  ramadanEnabled: boolean;
  quranTranslation: QuranTranslationChoice;
};

export const QURAN_TRANSLATION_CHOICES = ['french_rashid', 'french_montada', 'english_saheeh', 'none'] as const;
export type QuranTranslationChoice = (typeof QURAN_TRANSLATION_CHOICES)[number];

export const QUICK_ACCESS_MAX = 8;
export const QUICK_ACCESS_CANDIDATES = ['quran', 'invocations', 'dhikr', 'names', 'prophets', 'learn', 'pray', 'arabic', 'prayers', 'challenges', 'goals', 'journal', 'calendar', 'review'] as const;
export const DEFAULT_QUICK_ACCESS = ['quran', 'invocations', 'dhikr', 'names', 'prophets', 'pray', 'journal', 'calendar'];
export const HIJRI_OFFSETS = [-2, -1, 0, 1, 2] as const;

const isQuickAccess = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length <= QUICK_ACCESS_MAX && value.every((id) => (QUICK_ACCESS_CANDIDATES as readonly unknown[]).includes(id)) && new Set(value).size === value.length;

export const WEEK_START_OPTIONS = [1, 0, 6] as const;

export const DEFAULT_SETTINGS: Settings = {
  id: 'user',
  firstName: '',
  prayer: DEFAULT_PRAYER_SETTINGS,
  weekStartsOn: 1,
  hijriOffset: 0,
  quickAccess: DEFAULT_QUICK_ACCESS,
  ramadanEnabled: false,
  quranTranslation: 'french_rashid'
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
    hijriOffset: (HIJRI_OFFSETS as readonly number[]).includes(stored.hijriOffset ?? 99) ? (stored.hijriOffset as number) : 0,
    quickAccess: isQuickAccess(stored.quickAccess) ? stored.quickAccess : DEFAULT_QUICK_ACCESS,
    ramadanEnabled: stored.ramadanEnabled === true,
    quranTranslation: (QURAN_TRANSLATION_CHOICES as readonly string[]).includes(stored.quranTranslation ?? '') ? (stored.quranTranslation as QuranTranslationChoice) : 'french_rashid',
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

/** Backup check for the optional settings fields. */
export function validateOptionalSettings(record: Record<string, unknown>): string | null {
  if (record.hijriOffset !== undefined && !(HIJRI_OFFSETS as readonly unknown[]).includes(record.hijriOffset)) return 'hijriOffset';
  if (record.quickAccess !== undefined && !isQuickAccess(record.quickAccess)) return 'quickAccess';
  if (record.ramadanEnabled !== undefined && typeof record.ramadanEnabled !== 'boolean') return 'ramadanEnabled';
  if (record.quranTranslation !== undefined && !(QURAN_TRANSLATION_CHOICES as readonly unknown[]).includes(record.quranTranslation)) return 'quranTranslation';
  return null;
}
