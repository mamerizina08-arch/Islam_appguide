import { useLiveQuery } from 'dexie-react-hooks';
import type { Table } from 'dexie';
import { db, type SyncedRecord } from '../../data/db';
import { newId, saveRecord, softDelete } from '../../data/repository';
import { isValidDay } from '../../lib/days';

/** One record per Ramadan day: two-state ticks and a reading amount. Nothing marks a day as "missed". */
export interface RamadanDay extends SyncedRecord {
  hijriYear: number;
  day: number;
  date: string;
  fasted: boolean;
  nightPrayer: boolean;
  reading: number;
}

export interface RamadanPlan extends SyncedRecord {
  readingTarget: number | null;
  unit: 'pages' | 'juz';
}

export interface RamadanGoal extends SyncedRecord {
  hijriYear: number;
  title: string;
  done: boolean;
}

export const READING_MAX = 1000;
export const GOAL_MAX = 200;

const days = () => db.ramadanDays as unknown as Table<RamadanDay, string>;
const plans = () => db.ramadanPlans as unknown as Table<RamadanPlan, string>;
const goals = () => db.ramadanGoals as unknown as Table<RamadanGoal, string>;

export const ramadanDayId = (year: number, day: number) => `${year}-${day}`;

export async function updateRamadanDay(year: number, day: number, date: string, changes: Partial<Pick<RamadanDay, 'fasted' | 'nightPrayer' | 'reading'>>) {
  await db.transaction('rw', db.ramadanDays, async () => {
    const id = ramadanDayId(year, day);
    const existing = await days().get(id);
    const base = existing && !existing.deletedAt ? existing : { fasted: false, nightPrayer: false, reading: 0 };
    const reading = changes.reading !== undefined ? Math.max(0, Math.min(READING_MAX, Math.round(changes.reading))) : base.reading;
    await saveRecord<RamadanDay>('ramadanDays', { id, hijriYear: year, day, date, fasted: base.fasted, nightPrayer: base.nightPrayer, ...changes, reading });
  });
}

export async function setReadingPlan(year: number, readingTarget: number | null, unit: RamadanPlan['unit']) {
  const target = readingTarget && readingTarget > 0 ? Math.min(Math.round(readingTarget), READING_MAX * 30) : null;
  await saveRecord<RamadanPlan>('ramadanPlans', { id: String(year), readingTarget: target, unit });
}

export async function addRamadanGoal(year: number, title: string) {
  const clean = title.trim().slice(0, GOAL_MAX);
  if (clean) await saveRecord<RamadanGoal>('ramadanGoals', { id: newId(), hijriYear: year, title: clean, done: false });
}

export async function toggleRamadanGoal(goal: RamadanGoal, done: boolean) {
  await saveRecord<RamadanGoal>('ramadanGoals', { ...goal, done });
}

export async function deleteRamadanGoal(id: string) {
  await softDelete('ramadanGoals', id);
}

export async function loadRamadan(year: number) {
  const [dayList, plan, goalList] = await Promise.all([
    days().where('id').startsWith(`${year}-`).toArray(),
    plans().get(String(year)),
    goals().where('hijriYear').equals(year).toArray()
  ]);
  const byDay = new Map(dayList.filter((d) => !d.deletedAt && d.hijriYear === year).map((d) => [d.day, d]));
  return {
    byDay,
    plan: plan && !plan.deletedAt ? plan : null,
    goals: goalList.filter((g) => !g.deletedAt).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  };
}

export function useRamadan(year: number | undefined) {
  return useLiveQuery(() => (year ? loadRamadan(year) : Promise.resolve(null)), [year]);
}

const isYear = (v: unknown) => Number.isInteger(v) && (v as number) > 1300 && (v as number) < 1700;

export function validateRamadanDay(record: Record<string, unknown>): string | null {
  if (!isYear(record.hijriYear) || !Number.isInteger(record.day) || (record.day as number) < 1 || (record.day as number) > 30) return 'day';
  if (record.id !== ramadanDayId(record.hijriYear as number, record.day as number)) return 'id';
  if (!isValidDay(record.date)) return 'date';
  if (typeof record.fasted !== 'boolean' || typeof record.nightPrayer !== 'boolean') return 'ticks';
  if (!Number.isInteger(record.reading) || (record.reading as number) < 0 || (record.reading as number) > READING_MAX) return 'reading';
  return null;
}

export function validateRamadanPlan(record: Record<string, unknown>): string | null {
  if (!isYear(Number(record.id))) return 'id';
  if (record.readingTarget !== null && !(Number.isInteger(record.readingTarget) && (record.readingTarget as number) > 0)) return 'readingTarget';
  if (record.unit !== 'pages' && record.unit !== 'juz') return 'unit';
  return null;
}

export function validateRamadanGoal(record: Record<string, unknown>): string | null {
  if (!isYear(record.hijriYear)) return 'hijriYear';
  if (typeof record.title !== 'string' || !record.title.trim() || record.title.length > GOAL_MAX) return 'title';
  if (typeof record.done !== 'boolean') return 'done';
  return null;
}
