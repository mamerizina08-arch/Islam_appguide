import { useLiveQuery } from 'dexie-react-hooks';
import type { Table } from 'dexie';
import { db, type SyncedRecord } from '../../data/db';
import { newId, saveRecord, softDelete } from '../../data/repository';
import { useSettings } from '../../data/settings';
import { isValidDay, todayIso, weekStart } from '../../lib/days';

/**
 * Weekly goals. Each goal belongs to a week (its first day). A new week starts
 * with an empty list; past weeks stay in the history. A goal not done is only
 * carried over to the current week when the user chooses to.
 */
export interface Goal extends SyncedRecord {
  weekStart: string;
  title: string;
  done: boolean;
  order: number;
  /** Id of the goal this one was carried over from, if any. */
  carriedFrom: string | null;
}

export const GOAL_TITLE_MAX = 200;

const goals = () => db.goals as unknown as Table<Goal, string>;

export async function listGoals(week: string): Promise<Goal[]> {
  const list = await goals().where('weekStart').equals(week).toArray();
  return list.filter((goal) => !goal.deletedAt).sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
}

export async function addGoal(week: string, title: string, carriedFrom: string | null = null): Promise<Goal> {
  const clean = title.trim().slice(0, GOAL_TITLE_MAX);
  if (!clean) throw new Error('empty title');
  return db.transaction('rw', db.goals, async () => {
    const existing = await listGoals(week);
    const order = existing.length ? Math.max(...existing.map((goal) => goal.order)) + 1 : 0;
    return saveRecord<Goal>('goals', { id: newId(), weekStart: week, title: clean, done: false, order, carriedFrom });
  });
}

export async function updateGoal(id: string, changes: Partial<Pick<Goal, 'title' | 'done'>>): Promise<void> {
  await db.transaction('rw', db.goals, async () => {
    const goal = await goals().get(id);
    if (!goal || goal.deletedAt) return;
    const title = changes.title !== undefined ? changes.title.trim().slice(0, GOAL_TITLE_MAX) : goal.title;
    if (!title) return;
    await saveRecord<Goal>('goals', { ...goal, ...changes, title });
  });
}

export async function deleteGoal(id: string): Promise<void> {
  await softDelete('goals', id);
}

/** Copies an unfinished goal into another week (the original stays in its week's history). */
export async function carryOver(goal: Goal, toWeek: string): Promise<void> {
  const already = (await listGoals(toWeek)).some((g) => g.carriedFrom === goal.id);
  if (!already) await addGoal(toWeek, goal.title, goal.id);
}

export interface WeekHistory {
  weekStart: string;
  goals: Goal[];
}

export async function listPastWeeks(currentWeek: string): Promise<WeekHistory[]> {
  const all = (await goals().toArray()).filter((goal) => !goal.deletedAt && goal.weekStart < currentWeek);
  const byWeek = new Map<string, Goal[]>();
  for (const goal of all) byWeek.set(goal.weekStart, [...(byWeek.get(goal.weekStart) ?? []), goal]);
  return [...byWeek.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([week, list]) => ({ weekStart: week, goals: list.sort((a, b) => a.order - b.order) }));
}

/** First day of the current week, following the user's setting. */
export function useCurrentWeek(): string | undefined {
  const settings = useSettings();
  return settings ? weekStart(todayIso(), settings.weekStartsOn) : undefined;
}

export function useGoals(week: string | undefined) {
  return useLiveQuery(() => (week ? listGoals(week) : Promise.resolve([] as Goal[])), [week]);
}

export function usePastWeeks(week: string | undefined) {
  return useLiveQuery(() => (week ? listPastWeeks(week) : Promise.resolve([] as WeekHistory[])), [week]);
}

export function validateGoalRecord(record: Record<string, unknown>): string | null {
  if (!isValidDay(record.weekStart)) return 'weekStart';
  if (typeof record.title !== 'string' || !record.title.trim() || record.title.length > GOAL_TITLE_MAX) return 'title';
  if (typeof record.done !== 'boolean') return 'done';
  if (typeof record.order !== 'number' || !Number.isFinite(record.order)) return 'order';
  if (record.carriedFrom !== null && typeof record.carriedFrom !== 'string') return 'carriedFrom';
  return null;
}
