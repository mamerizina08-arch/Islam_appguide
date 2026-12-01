import { useLiveQuery } from 'dexie-react-hooks';
import type { Table } from 'dexie';
import { db, PRAYER_IDS, type PrayerId, type SyncedRecord } from '../../data/db';
import { newId, saveRecord } from '../../data/repository';

/**
 * Notification preferences, each one configurable on its own. They are only
 * saved for now: sending notifications needs Zina online and the user's
 * permission (see the honest notice on the screen).
 */
export const MINUTES_BEFORE = [0, 5, 10, 15, 30] as const;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface TimedPref {
  enabled: boolean;
  time: string;
}

export interface WeeklyPref extends TimedPref {
  weekday: number;
}

export interface PersonalReminder {
  id: string;
  label: string;
  time: string;
  days: number[];
  enabled: boolean;
}

export interface ReminderPrefs extends SyncedRecord {
  id: 'prefs';
  prayers: { enabled: boolean; minutesBefore: number; perPrayer: Record<PrayerId, boolean> };
  adhkarMorning: TimedPref;
  adhkarEvening: TimedPref;
  quran: TimedPref;
  challenges: { enabled: boolean };
  weeklyGoals: WeeklyPref;
  namesChallenge: WeeklyPref;
  personal: PersonalReminder[];
}

export type Prefs = Omit<ReminderPrefs, 'createdAt' | 'updatedAt' | 'deletedAt'>;

export const DEFAULT_PREFS: Prefs = {
  id: 'prefs',
  prayers: { enabled: false, minutesBefore: 0, perPrayer: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true } },
  adhkarMorning: { enabled: false, time: '07:00' },
  adhkarEvening: { enabled: false, time: '18:00' },
  quran: { enabled: false, time: '21:00' },
  challenges: { enabled: false },
  weeklyGoals: { enabled: false, weekday: 1, time: '09:00' },
  namesChallenge: { enabled: false, weekday: 1, time: '10:00' },
  personal: []
};

export const PERSONAL_MAX = 20;
export const LABEL_MAX = 80;

const table = () => db.notificationPrefs as unknown as Table<ReminderPrefs, string>;

export async function getPrefs(): Promise<Prefs> {
  const stored = await table().get('prefs');
  if (!stored || stored.deletedAt) return DEFAULT_PREFS;
  return {
    ...DEFAULT_PREFS,
    ...stored,
    prayers: { ...DEFAULT_PREFS.prayers, ...stored.prayers, perPrayer: { ...DEFAULT_PREFS.prayers.perPrayer, ...stored.prayers?.perPrayer } },
    personal: stored.personal ?? []
  };
}

export async function updatePrefs(change: (current: Prefs) => Prefs): Promise<void> {
  await db.transaction('rw', db.notificationPrefs, async () => {
    const next = change(await getPrefs());
    await saveRecord<ReminderPrefs>('notificationPrefs', { ...next, id: 'prefs' });
  });
}

export async function addPersonalReminder(label: string, time: string, days: number[]): Promise<void> {
  const clean = label.trim().slice(0, LABEL_MAX);
  if (!clean || !TIME.test(time) || days.length === 0) return;
  await updatePrefs((current) => ({
    ...current,
    personal: [...current.personal, { id: newId(), label: clean, time, days: [...new Set(days)].sort(), enabled: true }].slice(0, PERSONAL_MAX)
  }));
}

export function usePrefs() {
  return useLiveQuery(getPrefs, []);
}

const isTimed = (v: unknown) => typeof v === 'object' && v !== null && typeof (v as TimedPref).enabled === 'boolean' && TIME.test(String((v as TimedPref).time));
const isWeekday = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 6;

export function validatePrefsRecord(record: Record<string, unknown>): string | null {
  if (record.id !== 'prefs') return 'id';
  const p = record.prayers as ReminderPrefs['prayers'] | undefined;
  if (!p || typeof p.enabled !== 'boolean' || !(MINUTES_BEFORE as readonly number[]).includes(p.minutesBefore)) return 'prayers';
  if (!p.perPrayer || !PRAYER_IDS.every((id) => typeof p.perPrayer[id] === 'boolean')) return 'prayers.perPrayer';
  for (const key of ['adhkarMorning', 'adhkarEvening', 'quran'] as const) if (!isTimed(record[key])) return key;
  if (typeof (record.challenges as { enabled?: unknown } | undefined)?.enabled !== 'boolean') return 'challenges';
  for (const key of ['weeklyGoals', 'namesChallenge'] as const) {
    const v = record[key] as WeeklyPref | undefined;
    if (!isTimed(v) || !isWeekday(v?.weekday)) return key;
  }
  const personal = record.personal;
  if (!Array.isArray(personal) || personal.length > PERSONAL_MAX) return 'personal';
  for (const r of personal as PersonalReminder[]) {
    if (typeof r.id !== 'string' || typeof r.label !== 'string' || !r.label.trim() || r.label.length > LABEL_MAX) return 'personal.label';
    if (!TIME.test(String(r.time)) || typeof r.enabled !== 'boolean') return 'personal.time';
    if (!Array.isArray(r.days) || r.days.length === 0 || !r.days.every(isWeekday)) return 'personal.days';
  }
  return null;
}
