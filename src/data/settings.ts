import { useLiveQuery } from 'dexie-react-hooks';
import { db, type UserSettings } from './db';
import { saveRecord } from './repository';
import { readPreference, writePreference } from '../lib/preferences';

export const DEFAULT_SETTINGS: Omit<UserSettings, 'createdAt' | 'updatedAt' | 'deletedAt'> = {
  id: 'user',
  firstName: ''
};

export async function getSettings(): Promise<Omit<UserSettings, 'createdAt' | 'updatedAt' | 'deletedAt'>> {
  const stored = await db.settings.get('user');
  return stored && !stored.deletedAt ? { ...DEFAULT_SETTINGS, ...stored } : DEFAULT_SETTINGS;
}

/** Read and write happen in one transaction, so the change is committed as quickly as possible. */
export async function updateSettings(changes: Partial<Omit<UserSettings, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>>) {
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
