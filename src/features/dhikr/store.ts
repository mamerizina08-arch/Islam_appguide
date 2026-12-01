import { useLiveQuery } from 'dexie-react-hooks';
import type { Table } from 'dexie';
import { db, type SyncedRecord } from '../../data/db';
import { newId, saveRecord, softDelete } from '../../data/repository';
import { addDays, isValidDay, todayIso } from '../../lib/days';

/**
 * Personal dhikr counters. Predefined formulas (Arabic text, transliteration,
 * translation, source) are religious content and will only be added in step 4,
 * from verified sources. Here: the counting tool and the user's own counters.
 */
export interface DhikrCounter extends SyncedRecord {
  label: string;
  target: number | null;
  order: number;
}

export interface DhikrLog extends SyncedRecord {
  counterId: string;
  date: string;
  count: number;
}

export const LABEL_MAX = 80;
export const TARGET_MAX = 100_000;
export const COUNT_MAX = 1_000_000;

const counters = () => db.dhikrCounters as unknown as Table<DhikrCounter, string>;
const logs = () => db.dhikrLogs as unknown as Table<DhikrLog, string>;
export const dhikrLogId = (counterId: string, date: string) => `${counterId}:${date}`;

const cleanTarget = (target: number | null) => (target && Number.isInteger(target) && target > 0 ? Math.min(target, TARGET_MAX) : null);

export async function createCounter(label: string, target: number | null): Promise<DhikrCounter> {
  const clean = label.trim().slice(0, LABEL_MAX);
  if (!clean) throw new Error('empty label');
  const existing = (await counters().toArray()).filter((c) => !c.deletedAt);
  const order = existing.length ? Math.max(...existing.map((c) => c.order)) + 1 : 0;
  return saveRecord<DhikrCounter>('dhikrCounters', { id: newId(), label: clean, target: cleanTarget(target), order });
}

export async function updateCounter(id: string, changes: { label?: string; target?: number | null }): Promise<void> {
  await db.transaction('rw', db.dhikrCounters, async () => {
    const counter = await counters().get(id);
    if (!counter || counter.deletedAt) return;
    const label = changes.label !== undefined ? changes.label.trim().slice(0, LABEL_MAX) : counter.label;
    if (!label) return;
    await saveRecord<DhikrCounter>('dhikrCounters', { ...counter, label, target: changes.target !== undefined ? cleanTarget(changes.target) : counter.target });
  });
}

export async function deleteCounter(id: string): Promise<void> {
  await db.transaction('rw', db.dhikrCounters, db.dhikrLogs, async () => {
    await softDelete('dhikrCounters', id);
    for (const log of await logs().where('counterId').equals(id).toArray()) if (!log.deletedAt) await softDelete('dhikrLogs', log.id);
  });
}

/** Writes the absolute count for a day. Writes run in order, so the last tap always wins. */
export async function setDhikrCount(counterId: string, date: string, count: number): Promise<void> {
  const safe = Math.max(0, Math.min(COUNT_MAX, Math.round(count)));
  await saveRecord<DhikrLog>('dhikrLogs', { id: dhikrLogId(counterId, date), counterId, date, count: safe });
}

export async function getDhikrCount(counterId: string, date: string): Promise<number> {
  const log = await logs().get(dhikrLogId(counterId, date));
  return log && !log.deletedAt ? log.count : 0;
}

export interface CounterView {
  counter: DhikrCounter;
  today: number;
}

export async function listCounters(today = todayIso()): Promise<CounterView[]> {
  const list = (await counters().toArray()).filter((c) => !c.deletedAt).sort((a, b) => a.order - b.order);
  return Promise.all(list.map(async (counter) => ({ counter, today: await getDhikrCount(counter.id, today) })));
}

/** Counts for the last `days` days, oldest first. */
export async function history(counterId: string, days = 7, today = todayIso()): Promise<Array<{ date: string; count: number }>> {
  const dates = Array.from({ length: days }, (_, i) => addDays(today, i - days + 1));
  return Promise.all(dates.map(async (date) => ({ date, count: await getDhikrCount(counterId, date) })));
}

export function useCounters() {
  return useLiveQuery(() => listCounters(), []);
}

export function useCounter(id: string | undefined) {
  return useLiveQuery(async () => {
    if (!id) return null;
    const counter = await counters().get(id);
    if (!counter || counter.deletedAt) return null;
    return { counter, history: await history(id) };
  }, [id]);
}

export function validateCounterRecord(record: Record<string, unknown>): string | null {
  if (typeof record.label !== 'string' || !record.label.trim() || record.label.length > LABEL_MAX) return 'label';
  if (record.target !== null && !(Number.isInteger(record.target) && (record.target as number) > 0 && (record.target as number) <= TARGET_MAX)) return 'target';
  if (typeof record.order !== 'number') return 'order';
  return null;
}

export function validateDhikrLogRecord(record: Record<string, unknown>): string | null {
  if (typeof record.counterId !== 'string' || !isValidDay(record.date)) return 'date';
  if (record.id !== dhikrLogId(record.counterId, record.date as string)) return 'id';
  if (!Number.isInteger(record.count) || (record.count as number) < 0 || (record.count as number) > COUNT_MAX) return 'count';
  return null;
}
