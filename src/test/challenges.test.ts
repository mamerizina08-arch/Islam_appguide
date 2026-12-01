import { describe, expect, it } from 'vitest';
import { canLog, effectiveTarget, statusOf, validateChallenge, type Challenge, type ChallengeInput } from '../features/challenges/model';
import { createChallenge, deleteChallenge, loadChallengeViews, setChallengeCount, updateChallenge } from '../features/challenges/store';
import { db } from '../data/db';
import { createBackup, deleteAllLocalData, importBackup, parseBackup } from '../data/backup';

const input = (overrides: Partial<ChallengeInput> = {}): ChallengeInput => ({
  title: 'Lire le Coran',
  description: '',
  startDate: '2026-12-01',
  endDate: '2026-12-30',
  frequency: 'daily',
  timesPerWeek: 3,
  target: null,
  reminder: { enabled: false, time: '08:00' },
  ...overrides
});

const challenge = (overrides: Partial<Challenge> = {}): Challenge => ({
  id: 'c1',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  deletedAt: null,
  state: 'active',
  ...input(),
  ...overrides
});

describe('challenge rules', () => {
  it('derives the goal from the dates and the frequency', () => {
    expect(effectiveTarget(input())).toBe(30);
    expect(effectiveTarget(input({ frequency: 'weekly', timesPerWeek: 3, endDate: '2026-12-28' }))).toBe(12);
    expect(effectiveTarget(input({ target: 25 }))).toBe(25);
    expect(effectiveTarget(input({ frequency: 'free', endDate: null }))).toBeNull();
  });

  it('computes the status from dates, progress and the user’s choices', () => {
    expect(statusOf(challenge(), 0, '2026-11-30')).toBe('upcoming');
    expect(statusOf(challenge(), 3, '2026-12-10')).toBe('ongoing');
    expect(statusOf(challenge(), 3, '2026-12-31')).toBe('completed');
    expect(statusOf(challenge({ target: 3 }), 3, '2026-12-10')).toBe('completed');
    expect(statusOf(challenge({ state: 'paused' }), 3, '2026-12-10')).toBe('paused');
    expect(statusOf(challenge({ state: 'abandoned' }), 3, '2026-12-10')).toBe('abandoned');
  });

  it('only allows logging an ongoing challenge, within its period, never in the future', () => {
    const c = challenge();
    expect(canLog(c, 'ongoing', '2026-12-10', '2026-12-10')).toBe(true);
    expect(canLog(c, 'ongoing', '2026-12-11', '2026-12-10')).toBe(false);
    expect(canLog(c, 'ongoing', '2026-11-30', '2026-12-10')).toBe(false);
    expect(canLog(c, 'paused', '2026-12-10', '2026-12-10')).toBe(false);
  });

  it('validates the form', () => {
    expect(validateChallenge(input())).toEqual({});
    expect(validateChallenge(input({ title: '  ' })).title).toBe('challengesPage.errors.titleRequired');
    expect(validateChallenge(input({ endDate: '2026-11-01' })).endDate).toBe('challengesPage.errors.endBeforeStart');
    expect(validateChallenge(input({ frequency: 'weekly', timesPerWeek: 9 })).timesPerWeek).toBeDefined();
    expect(validateChallenge(input({ target: 0 })).target).toBeDefined();
    expect(validateChallenge(input({ reminder: { enabled: true, time: '25:00' } })).reminder).toBeDefined();
  });
});

describe('challenge storage', () => {
  it('creates, tracks, pauses and deletes a challenge', async () => {
    const created = await createChallenge(input({ startDate: '2026-12-01', endDate: null, target: 10 }));
    await setChallengeCount(created.id, '2026-12-01', 1);
    await setChallengeCount(created.id, '2026-12-02', 1);
    let [view] = await loadChallengeViews('2026-12-02');
    expect(view).toMatchObject({ progress: 2, status: 'ongoing' });

    await setChallengeCount(created.id, '2026-12-02', 0);
    [view] = await loadChallengeViews('2026-12-02');
    expect(view?.progress).toBe(1);

    await updateChallenge(created.id, { state: 'paused' });
    [view] = await loadChallengeViews('2026-12-02');
    expect(view?.status).toBe('paused');

    await deleteChallenge(created.id);
    expect(await loadChallengeViews('2026-12-02')).toEqual([]);
    const logs = await db.challengeLogs.toArray();
    expect(logs.every((log) => log.deletedAt)).toBe(true);
  });

  it('survives an export and an import', async () => {
    const created = await createChallenge(input());
    await setChallengeCount(created.id, '2026-12-03', 1);
    const file = JSON.stringify(await createBackup());
    await deleteAllLocalData();
    await importBackup(await parseBackup(file), 'replace');
    const [view] = await loadChallengeViews('2026-12-04');
    expect(view).toMatchObject({ progress: 1, challenge: { title: 'Lire le Coran' } });
  });

  it('refuses a backup with an invalid challenge', async () => {
    await createChallenge(input());
    const backup = JSON.parse(JSON.stringify(await createBackup()));
    backup.checksum = null;
    backup.tables.challenges[0].frequency = 'sometimes';
    await expect(parseBackup(JSON.stringify(backup))).rejects.toThrow(/invalidStructure/);
  });
});
