import { useLiveQuery } from 'dexie-react-hooks';
import { db, PRAYER_IDS, type PrayerId, type PrayerLog } from './db';
import { saveRecord } from './repository';

/** Two states only: a prayer is ticked ("effectuée"), or not. No other status, no judgement. */
export async function setPrayerDone(date: string, prayer: PrayerId, done: boolean): Promise<void> {
  await db.transaction('rw', db.prayerLogs, async () => {
    const existing = await db.prayerLogs.get(date);
    const current = new Set(existing && !existing.deletedAt ? existing.done : []);
    if (done) current.add(prayer);
    else current.delete(prayer);
    // Keep the canonical prayer order.
    await saveRecord<PrayerLog>('prayerLogs', { id: date, date, done: PRAYER_IDS.filter((id) => current.has(id)) });
  });
}

export async function getPrayersDone(date: string): Promise<PrayerId[]> {
  const log = await db.prayerLogs.get(date);
  return log && !log.deletedAt ? log.done : [];
}

export function usePrayersDone(date: string | undefined): PrayerId[] | undefined {
  return useLiveQuery(() => (date ? getPrayersDone(date) : Promise.resolve([] as PrayerId[])), [date]);
}
