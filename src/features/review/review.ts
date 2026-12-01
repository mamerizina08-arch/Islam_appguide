import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { addDays } from '../../lib/days';
import type { EntryKind } from '../myspace/store';

/**
 * Weekly review, computed only from the user's own data on this device.
 * It adds up what was done; it never compares weeks, people, or shows what is "missing".
 */
export interface WeekReview {
  weekStart: string;
  prayers: { total: number; days: number };
  dhikr: { total: number; days: number };
  challenges: { checkIns: number; titles: string[] };
  goals: { done: number; total: number };
  writings: { total: number; byKind: Partial<Record<EntryKind, number>> };
  ramadan: { fasted: number; nights: number } | null;
  hasActivity: boolean;
}

type Row = Record<string, unknown> & { deletedAt: string | null };
const active = <T extends Row>(rows: T[]) => rows.filter((row) => !row.deletedAt);

export async function computeReview(weekStart: string): Promise<WeekReview> {
  const end = addDays(weekStart, 6);
  const inWeek = (date: unknown) => typeof date === 'string' && date >= weekStart && date <= end;

  const [prayerLogs, dhikrLogs, challengeLogs, challenges, goals, journal, ramadanDays] = await Promise.all([
    db.prayerLogs.where('date').between(weekStart, end, true, true).toArray(),
    db.dhikrLogs.where('date').between(weekStart, end, true, true).toArray(),
    db.challengeLogs.where('date').between(weekStart, end, true, true).toArray(),
    db.challenges.toArray(),
    db.goals.where('weekStart').equals(weekStart).toArray(),
    db.journal.toArray(),
    db.ramadanDays.where('date').between(weekStart, end, true, true).toArray()
  ]);

  const prayers = active(prayerLogs as unknown as Row[]).map((log) => (log.done as string[]).length);
  const dhikr = active(dhikrLogs as unknown as Row[]).map((log) => log.count as number).filter((count) => count > 0);
  const checkIns = active(challengeLogs as unknown as Row[]).filter((log) => (log.count as number) > 0);
  const challengeIds = new Set(checkIns.map((log) => log.challengeId as string));
  const titles = active(challenges as unknown as Row[])
    .filter((c) => challengeIds.has(c.id as string))
    .map((c) => c.title as string);
  const weekGoals = active(goals as unknown as Row[]);
  const writings = active(journal as unknown as Row[]).filter((entry) => inWeek(entry.entryDate));
  const byKind: Partial<Record<EntryKind, number>> = {};
  for (const entry of writings) byKind[entry.kind as EntryKind] = (byKind[entry.kind as EntryKind] ?? 0) + 1;
  const ramadan = active(ramadanDays as unknown as Row[]);

  const review: WeekReview = {
    weekStart,
    prayers: { total: prayers.reduce((a, b) => a + b, 0), days: prayers.filter((n) => n > 0).length },
    dhikr: { total: dhikr.reduce((a, b) => a + b, 0), days: dhikr.length },
    challenges: { checkIns: checkIns.reduce((sum, log) => sum + (log.count as number), 0), titles },
    goals: { done: weekGoals.filter((goal) => goal.done).length, total: weekGoals.length },
    writings: { total: writings.length, byKind },
    ramadan: ramadan.length ? { fasted: ramadan.filter((d) => d.fasted).length, nights: ramadan.filter((d) => d.nightPrayer).length } : null,
    hasActivity: false
  };
  review.hasActivity =
    review.prayers.total + review.dhikr.total + review.challenges.checkIns + review.goals.done + review.writings.total + (review.ramadan ? review.ramadan.fasted + review.ramadan.nights : 0) > 0;
  return review;
}

export function useReview(weekStart: string | undefined) {
  return useLiveQuery(() => (weekStart ? computeReview(weekStart) : Promise.resolve(null)), [weekStart]);
}
