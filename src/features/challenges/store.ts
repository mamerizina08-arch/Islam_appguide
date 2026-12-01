import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { newId, nowIso, saveRecord, softDelete } from '../../data/repository';
import { todayIso } from '../../lib/days';
import { logId, progressOf, statusOf, type Challenge, type ChallengeInput, type ChallengeLog, type ChallengeStatus, type ManualState } from './model';

export interface ChallengeView {
  challenge: Challenge;
  progress: number;
  status: ChallengeStatus;
  logs: ChallengeLog[];
}

const challenges = () => db.challenges as unknown as import('dexie').Table<Challenge, string>;
const logs = () => db.challengeLogs as unknown as import('dexie').Table<ChallengeLog, string>;

export async function createChallenge(input: ChallengeInput): Promise<Challenge> {
  return saveRecord<Challenge>('challenges', { ...input, id: newId(), state: 'active' });
}

export async function updateChallenge(id: string, input: Partial<ChallengeInput> & { state?: ManualState }): Promise<void> {
  await db.transaction('rw', db.challenges, async () => {
    const existing = await challenges().get(id);
    if (!existing || existing.deletedAt) throw new Error('not found');
    await saveRecord<Challenge>('challenges', { ...existing, ...input, id });
  });
}

/** Deletes the challenge and its tracking (soft deletion, so other devices can follow later). */
export async function deleteChallenge(id: string): Promise<void> {
  await db.transaction('rw', db.challenges, db.challengeLogs, async () => {
    await softDelete('challenges', id);
    const related = await logs().where('challengeId').equals(id).toArray();
    for (const log of related) if (!log.deletedAt) await softDelete('challengeLogs', log.id);
  });
}

/** Sets the count for a day (0 removes the day from the progress). */
export async function setChallengeCount(challengeId: string, date: string, count: number): Promise<void> {
  const id = logId(challengeId, date);
  const safe = Math.max(0, Math.min(1000, Math.round(count)));
  await db.transaction('rw', db.challengeLogs, async () => {
    if (safe === 0) {
      const existing = await logs().get(id);
      if (existing && !existing.deletedAt) await softDelete('challengeLogs', id);
      return;
    }
    await saveRecord<ChallengeLog>('challengeLogs', { id, challengeId, date, count: safe });
  });
}

export async function loadChallengeViews(today = todayIso()): Promise<ChallengeView[]> {
  const [all, allLogs] = await Promise.all([challenges().toArray(), logs().toArray()]);
  const byChallenge = new Map<string, ChallengeLog[]>();
  for (const log of allLogs) {
    if (log.deletedAt) continue;
    const list = byChallenge.get(log.challengeId) ?? [];
    list.push(log);
    byChallenge.set(log.challengeId, list);
  }
  return all
    .filter((c) => !c.deletedAt)
    .map((challenge) => {
      const own = (byChallenge.get(challenge.id) ?? []).sort((a, b) => b.date.localeCompare(a.date));
      const progress = progressOf(own);
      return { challenge, logs: own, progress, status: statusOf(challenge, progress, today) };
    })
    .sort((a, b) => a.challenge.startDate.localeCompare(b.challenge.startDate) || a.challenge.createdAt.localeCompare(b.challenge.createdAt));
}

export function useChallengeViews(): ChallengeView[] | undefined {
  // `today` is re-read on each change; a re-render at midnight is not needed for this list.
  return useLiveQuery(() => loadChallengeViews(), []);
}

export function useChallengeView(id: string | undefined): ChallengeView | null | undefined {
  return useLiveQuery(async () => {
    if (!id) return null;
    const views = await loadChallengeViews();
    return views.find((view) => view.challenge.id === id) ?? null;
  }, [id]);
}

export { nowIso };
