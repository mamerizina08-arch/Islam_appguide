import { db, PRAYER_IDS, SYNCED_TABLES, syncedTable, type SyncedTableName } from './db';
import { nowIso } from './repository';
import { resetPushCursor } from '../features/account/syncCursor';
import { validateOptionalSettings } from './settings';
import { validatePrayerSettings } from '../features/prayers/prayerSettings';
import { validateChallengeLogRecord, validateChallengeRecord } from '../features/challenges/model';
import { validateGoalRecord } from '../features/goals/store';
import { validateMarkRecord } from '../features/library/store';
import { validatePrefsRecord } from '../features/reminders/store';
import { validateRamadanDay, validateRamadanGoal, validateRamadanPlan } from '../features/calendar/ramadanStore';
import { validateEntryRecord } from '../features/myspace/store';
import { validateCounterRecord, validateDhikrLogRecord } from '../features/dhikr/store';

/**
 * Backup file format (JSON).
 *
 *  {
 *    "format": "zina-backup",
 *    "version": 1,
 *    "exportedAt": "2026-12-01T10:00:00.000Z",
 *    "counts": { "settings": 1, ... },
 *    "checksum": "<SHA-256 of the tables>",
 *    "tables": { "settings": [ ... ], ... }
 *  }
 *
 * Reliability rules:
 *  - a file is fully checked BEFORE anything changes;
 *  - an import is all-or-nothing (one database transaction);
 *  - the previous state is kept locally to undo the last import.
 */
export const BACKUP_FORMAT = 'zina-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 50 * 1024 * 1024;

export type BackupTables = Record<SyncedTableName, Record<string, unknown>[]>;

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  counts: Record<SyncedTableName, number>;
  checksum: string | null;
  tables: BackupTables;
}

export type BackupErrorCode = 'tooLarge' | 'notJson' | 'notZina' | 'newerVersion' | 'invalidStructure' | 'checksumMismatch';

export class BackupError extends Error {
  constructor(
    public readonly code: BackupErrorCode,
    public readonly detail?: string
  ) {
    super(detail ? `${code}: ${detail}` : code);
  }
}

/* ---------- Canonical JSON + checksum ---------- */

/** JSON with object keys sorted, so the same data always gives the same text (and checksum). */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.keys(value as Record<string, unknown>)
      .sort()
      .filter((key) => (value as Record<string, unknown>)[key] !== undefined)
      .map((key) => `${JSON.stringify(key)}:${canonicalJson((value as Record<string, unknown>)[key])}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value);
}

async function sha256(text: string): Promise<string | null> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return null; // Only outside secure contexts; the app itself always runs over HTTPS.
  const digest = await subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/* ---------- Validation ---------- */

const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;

const isIsoDateTime = (value: unknown) => typeof value === 'string' && ISO_DATE_TIME.test(value) && !Number.isNaN(Date.parse(value));

type Validator = (record: Record<string, unknown>) => string | null;

const baseValidator: Validator = (record) => {
  if (typeof record.id !== 'string' || record.id.length === 0 || record.id.length > 100) return 'id';
  if (!isIsoDateTime(record.createdAt)) return 'createdAt';
  if (!isIsoDateTime(record.updatedAt)) return 'updatedAt';
  if (record.deletedAt !== null && !isIsoDateTime(record.deletedAt)) return 'deletedAt';
  return null;
};

/** Table-specific checks. Features added later in step 3 add their own here. */
const tableValidators: Partial<Record<SyncedTableName, Validator>> = {
  settings: (record) => {
    if (record.id !== 'user') return 'id';
    if (typeof record.firstName !== 'string' || record.firstName.length > 40) return 'firstName';
    if (record.weekStartsOn !== undefined && ![0, 1, 6].includes(record.weekStartsOn as number)) return 'weekStartsOn';
    const optional = validateOptionalSettings(record);
    if (optional) return optional;
    if (record.prayer !== undefined) return validatePrayerSettings(record.prayer);
    return null;
  },
  challenges: validateChallengeRecord,
  goals: validateGoalRecord,
  favorites: validateMarkRecord,
  notificationPrefs: validatePrefsRecord,
  ramadanDays: validateRamadanDay,
  ramadanPlans: validateRamadanPlan,
  ramadanGoals: validateRamadanGoal,
  journal: validateEntryRecord,
  dhikrCounters: validateCounterRecord,
  dhikrLogs: validateDhikrLogRecord,
  challengeLogs: validateChallengeLogRecord,
  prayerLogs: (record) => {
    if (typeof record.date !== 'string' || !DAY.test(record.date) || record.id !== record.date) return 'date';
    if (!Array.isArray(record.done) || record.done.some((p) => !(PRAYER_IDS as readonly unknown[]).includes(p))) return 'done';
    if (new Set(record.done).size !== record.done.length) return 'done';
    return null;
  }
};

/** Checks one record of a user table (used for backups and for records received from the server). */
export function validateRecord(name: SyncedTableName, record: unknown): string | null {
  if (!isPlainObject(record)) return 'record';
  return baseValidator(record) ?? tableValidators[name]?.(record) ?? null;
}

function validateTables(raw: unknown): BackupTables {
  if (!isPlainObject(raw)) throw new BackupError('invalidStructure', 'tables');
  const tables = {} as BackupTables;
  for (const name of SYNCED_TABLES) {
    const list = raw[name] ?? [];
    if (!Array.isArray(list)) throw new BackupError('invalidStructure', name);
    const ids = new Set<string>();
    list.forEach((record, index) => {
      if (!isPlainObject(record)) throw new BackupError('invalidStructure', `${name}[${index}]`);
      const problem = baseValidator(record) ?? tableValidators[name]?.(record) ?? null;
      if (problem) throw new BackupError('invalidStructure', `${name}[${index}].${problem}`);
      if (ids.has(record.id as string)) throw new BackupError('invalidStructure', `${name}[${index}].id (duplicate)`);
      ids.add(record.id as string);
    });
    tables[name] = list as Record<string, unknown>[];
  }
  return tables;
}

/* ---------- Export ---------- */

async function readTables(): Promise<BackupTables> {
  const tables = {} as BackupTables;
  for (const name of SYNCED_TABLES) {
    const records = await syncedTable(name).toArray();
    tables[name] = records.sort((a, b) => String(a.id).localeCompare(String(b.id)));
  }
  return tables;
}

const countsOf = (tables: BackupTables) =>
  Object.fromEntries(SYNCED_TABLES.map((name) => [name, tables[name].filter((r) => !r.deletedAt).length])) as Record<SyncedTableName, number>;

/** Every record is exported, including dated soft deletions (needed to merge correctly later). */
export async function createBackup(): Promise<Backup> {
  const tables = await db.transaction('r', SYNCED_TABLES.map(syncedTable), readTables);
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: nowIso(),
    counts: countsOf(tables),
    checksum: await sha256(canonicalJson(tables)),
    tables
  };
}

export function backupFileName(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `zina-sauvegarde-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}

/* ---------- Import ---------- */

/** Reads and fully checks a backup file. Throws a BackupError; never touches the database. */
export async function parseBackup(text: string): Promise<Backup> {
  if (text.length > MAX_BACKUP_BYTES) throw new BackupError('tooLarge');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('notJson');
  }
  if (!isPlainObject(raw) || raw.format !== BACKUP_FORMAT) throw new BackupError('notZina');
  if (typeof raw.version !== 'number' || !Number.isInteger(raw.version) || raw.version < 1) throw new BackupError('invalidStructure', 'version');
  if (raw.version > BACKUP_VERSION) throw new BackupError('newerVersion');
  if (!isIsoDateTime(raw.exportedAt)) throw new BackupError('invalidStructure', 'exportedAt');

  const tables = validateTables(raw.tables);

  if (raw.checksum !== null && raw.checksum !== undefined) {
    if (typeof raw.checksum !== 'string') throw new BackupError('invalidStructure', 'checksum');
    const actual = await sha256(canonicalJson(tables));
    if (actual !== null && actual !== raw.checksum) throw new BackupError('checksumMismatch');
  }

  return {
    format: BACKUP_FORMAT,
    version: raw.version,
    exportedAt: raw.exportedAt as string,
    counts: countsOf(tables),
    checksum: (raw.checksum as string | null | undefined) ?? null,
    tables
  };
}

export type ImportMode = 'merge' | 'replace';

export interface ImportResult {
  added: number;
  updated: number;
  kept: number;
}

const allTables = () => [...SYNCED_TABLES.map(syncedTable), db.importSnapshots];

/**
 * Applies a checked backup, all-or-nothing.
 *  - merge:   each record is kept in its most recent version (by updatedAt);
 *  - replace: the device's data becomes exactly the file's data.
 * The current state is saved first, so this import can be undone.
 */
export async function importBackup(backup: Backup, mode: ImportMode): Promise<ImportResult> {
  resetPushCursor();
  return db.transaction('rw', allTables(), async () => {
    const current = await readTables();
    await db.importSnapshots.put({ id: 'last', takenAt: nowIso(), tables: current });

    const result: ImportResult = { added: 0, updated: 0, kept: 0 };
    for (const name of SYNCED_TABLES) {
      const target = syncedTable(name);
      const incoming = backup.tables[name];
      if (mode === 'replace') {
        await target.clear();
        await target.bulkPut(incoming);
        result.added += incoming.length;
        continue;
      }
      const existingById = new Map(current[name].map((record) => [record.id as string, record]));
      const toWrite = incoming.filter((record) => {
        const existing = existingById.get(record.id as string);
        if (!existing) {
          result.added += 1;
          return true;
        }
        if (String(record.updatedAt) > String(existing.updatedAt)) {
          result.updated += 1;
          return true;
        }
        result.kept += 1;
        return false;
      });
      if (toWrite.length) await target.bulkPut(toWrite);
    }
    return result;
  });
}

export async function getLastImportSnapshot() {
  return db.importSnapshots.get('last');
}

/** Undoes the last import by restoring the state saved just before it. */
export async function undoLastImport(): Promise<boolean> {
  resetPushCursor();
  return db.transaction('rw', allTables(), async () => {
    const snapshot = await db.importSnapshots.get('last');
    if (!snapshot) return false;
    for (const name of SYNCED_TABLES) {
      await syncedTable(name).clear();
      await syncedTable(name).bulkPut((snapshot.tables[name] ?? []) as Record<string, unknown>[]);
    }
    await db.importSnapshots.delete('last');
    return true;
  });
}

/** Erases all of the user's data on this device (after explicit confirmation in the UI). */
export async function deleteAllLocalData(): Promise<void> {
  await db.transaction('rw', allTables(), async () => {
    for (const table of allTables()) await table.clear();
  });
}

export async function countActiveRecords(): Promise<number> {
  let total = 0;
  for (const name of SYNCED_TABLES) {
    total += await syncedTable(name).filter((record) => !record.deletedAt).count();
  }
  return total;
}
