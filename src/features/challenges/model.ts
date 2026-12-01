import type { SyncedRecord } from '../../data/db';
import { addDays, daysBetween, isValidDay } from '../../lib/days';

/**
 * A personal challenge. Its displayed status is derived from the dates and from
 * what has been accomplished. Nothing is ever counted against the user:
 * progress only adds up what was done, missed days are not tracked.
 */
export type Frequency = 'daily' | 'weekly' | 'free';
export type ManualState = 'active' | 'paused' | 'abandoned' | 'completed';
export type ChallengeStatus = 'upcoming' | 'ongoing' | 'completed' | 'paused' | 'abandoned';

export const STATUS_ORDER: ChallengeStatus[] = ['ongoing', 'upcoming', 'paused', 'completed', 'abandoned'];

export interface Challenge extends SyncedRecord {
  title: string;
  description: string;
  startDate: string;
  endDate: string | null;
  frequency: Frequency;
  /** For "weekly": how many times per week (1–7). */
  timesPerWeek: number;
  /** Optional explicit goal (number of times). Otherwise derived from dates and frequency. */
  target: number | null;
  reminder: { enabled: boolean; time: string };
  state: ManualState;
}

export interface ChallengeLog extends SyncedRecord {
  challengeId: string;
  date: string;
  count: number;
}

export type ChallengeInput = Omit<Challenge, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'state'>;

export const LIMITS = { title: 120, description: 2000, target: 10000 };

export const logId = (challengeId: string, date: string) => `${challengeId}:${date}`;

export function durationDays(challenge: Pick<Challenge, 'startDate' | 'endDate'>): number | null {
  return challenge.endDate ? daysBetween(challenge.startDate, challenge.endDate) + 1 : null;
}

/** The goal: explicit target, or every day of the period, or N times per week over the period. */
export function effectiveTarget(challenge: Pick<Challenge, 'startDate' | 'endDate' | 'frequency' | 'timesPerWeek' | 'target'>): number | null {
  if (challenge.target) return challenge.target;
  const days = durationDays(challenge);
  if (!days) return null;
  if (challenge.frequency === 'daily') return days;
  if (challenge.frequency === 'weekly') return Math.ceil(days / 7) * challenge.timesPerWeek;
  return null;
}

export function progressOf(logs: Pick<ChallengeLog, 'count' | 'deletedAt'>[]): number {
  return logs.reduce((sum, log) => (log.deletedAt ? sum : sum + log.count), 0);
}

export function statusOf(challenge: Challenge, progress: number, today: string): ChallengeStatus {
  if (challenge.state === 'abandoned') return 'abandoned';
  if (challenge.state === 'completed') return 'completed';
  if (challenge.state === 'paused') return 'paused';
  if (today < challenge.startDate) return 'upcoming';
  const target = effectiveTarget(challenge);
  if ((challenge.endDate && today > challenge.endDate) || (target !== null && progress >= target)) return 'completed';
  return 'ongoing';
}

/** Only an ongoing challenge can be logged, and only on days within its period, never in the future. */
export function canLog(challenge: Challenge, status: ChallengeStatus, date: string, today: string): boolean {
  if (status !== 'ongoing') return false;
  if (date > today || date < challenge.startDate) return false;
  return !challenge.endDate || date <= challenge.endDate;
}

export type ChallengeErrors = Partial<Record<'title' | 'startDate' | 'endDate' | 'timesPerWeek' | 'target' | 'reminder', string>>;

/** Returns error keys (i18n) per field; empty object when valid. */
export function validateChallenge(input: ChallengeInput): ChallengeErrors {
  const errors: ChallengeErrors = {};
  if (!input.title.trim()) errors.title = 'challengesPage.errors.titleRequired';
  else if (input.title.length > LIMITS.title) errors.title = 'challengesPage.errors.titleTooLong';
  if (!isValidDay(input.startDate)) errors.startDate = 'challengesPage.errors.date';
  if (input.endDate !== null) {
    if (!isValidDay(input.endDate)) errors.endDate = 'challengesPage.errors.date';
    else if (isValidDay(input.startDate) && input.endDate < input.startDate) errors.endDate = 'challengesPage.errors.endBeforeStart';
  }
  if (input.frequency === 'weekly' && !(Number.isInteger(input.timesPerWeek) && input.timesPerWeek >= 1 && input.timesPerWeek <= 7)) errors.timesPerWeek = 'challengesPage.errors.timesPerWeek';
  if (input.target !== null && !(Number.isInteger(input.target) && input.target >= 1 && input.target <= LIMITS.target)) errors.target = 'challengesPage.errors.target';
  if (input.reminder.enabled && !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.reminder.time)) errors.reminder = 'challengesPage.errors.time';
  return errors;
}

/** Backup check for a stored challenge. Returns the first invalid field, or null. */
export function validateChallengeRecord(record: Record<string, unknown>): string | null {
  if (typeof record.title !== 'string' || typeof record.description !== 'string' || record.description.length > LIMITS.description) return 'text';
  if (!['daily', 'weekly', 'free'].includes(record.frequency as string)) return 'frequency';
  if (!['active', 'paused', 'abandoned', 'completed'].includes(record.state as string)) return 'state';
  const reminder = record.reminder as { enabled?: unknown; time?: unknown } | undefined;
  if (!reminder || typeof reminder.enabled !== 'boolean' || typeof reminder.time !== 'string') return 'reminder';
  const errors = validateChallenge(record as unknown as ChallengeInput);
  const first = Object.keys(errors)[0];
  return first ?? null;
}

export function validateChallengeLogRecord(record: Record<string, unknown>): string | null {
  if (typeof record.challengeId !== 'string' || !isValidDay(record.date)) return 'date';
  if (record.id !== logId(record.challengeId, record.date as string)) return 'id';
  if (!Number.isInteger(record.count) || (record.count as number) < 0 || (record.count as number) > 1000) return 'count';
  return null;
}

export const DURATION_PRESETS = [7, 30, 40];

export function endDateForDuration(startDate: string, days: number): string {
  return addDays(startDate, days - 1);
}
