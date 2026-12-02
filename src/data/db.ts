import Dexie, { type EntityTable, type Table } from 'dexie';

/**
 * Zina's on-device database (IndexedDB, through Dexie).
 *
 * Every synced record carries the same base fields, so that the future
 * account synchronisation (step 3.10) can merge changes record by record:
 *  - id         unique identifier (UUID, or a natural key such as a date)
 *  - createdAt  ISO date-time of creation
 *  - updatedAt  ISO date-time of the last change (the most recent wins)
 *  - deletedAt  null, or the ISO date-time of a "soft" deletion
 *
 * Nothing in this database is religious content: it only holds the user's
 * own data. Verified religious content will live in separate, read-only
 * stores (step 4).
 */
export interface SyncedRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export const PRAYER_IDS: readonly PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export interface UserSettings extends SyncedRecord {
  id: 'user';
  firstName: string;
  /** Absent in records saved before step 3.2: defaults apply. */
  prayer?: import('../features/prayers/prayerSettings').PrayerSettings;
  /** 0 = Sunday, 1 = Monday (default), 6 = Saturday. */
  weekStartsOn?: number;
  /** Days added to the calculated Hijri date (−2 … +2), to follow local moon sighting. */
  hijriOffset?: number;
  /** Section ids shown in the iPhone dashboard quick access (max 8). */
  quickAccess?: string[];
  /** Whether the Ramadan space is shown. */
  ramadanEnabled?: boolean;
  /** Quran translation shown under the Arabic text ('none' = Arabic only). */
  quranTranslation?: string;
}

/** One record per day. Two states only: a prayer is in `done`, or it is not ticked. */
export interface PrayerLog extends SyncedRecord {
  date: string; // YYYY-MM-DD, also used as id
  done: PrayerId[];
}

/** Records of features built later in step 3; their precise fields are defined with each feature. */
export type FeatureRecord = SyncedRecord & Record<string, unknown>;

/** Local-only safety copy taken right before an import, to be able to undo it. Never exported. */
export interface ImportSnapshot {
  id: 'last';
  takenAt: string;
  tables: Record<string, unknown[]>;
}

export class ZinaDatabase extends Dexie {
  settings!: EntityTable<UserSettings, 'id'>;
  prayerLogs!: EntityTable<PrayerLog, 'id'>;
  challenges!: EntityTable<FeatureRecord, 'id'>;
  challengeLogs!: EntityTable<FeatureRecord, 'id'>;
  goals!: EntityTable<FeatureRecord, 'id'>;
  dhikrCounters!: EntityTable<FeatureRecord, 'id'>;
  dhikrLogs!: EntityTable<FeatureRecord, 'id'>;
  journal!: EntityTable<FeatureRecord, 'id'>;
  favorites!: EntityTable<FeatureRecord, 'id'>;
  ramadanDays!: EntityTable<FeatureRecord, 'id'>;
  notificationPrefs!: EntityTable<FeatureRecord, 'id'>;
  ramadanPlans!: EntityTable<FeatureRecord, 'id'>;
  ramadanGoals!: EntityTable<FeatureRecord, 'id'>;
  importSnapshots!: EntityTable<ImportSnapshot, 'id'>;

  constructor(name = 'zina') {
    super(name);
    this.version(1).stores({
      settings: '&id, updatedAt',
      prayerLogs: '&id, updatedAt, date',
      challenges: '&id, updatedAt',
      challengeLogs: '&id, updatedAt, challengeId, date',
      goals: '&id, updatedAt, weekStart',
      dhikrCounters: '&id, updatedAt',
      dhikrLogs: '&id, updatedAt, counterId, date',
      journal: '&id, updatedAt, kind, createdAt',
      favorites: '&id, updatedAt, kind',
      ramadanDays: '&id, updatedAt, date',
      notificationPrefs: '&id, updatedAt',
      importSnapshots: '&id'
    });
    // Version 2 (step 3.7): Ramadan reading plan and personal Ramadan goals.
    this.version(2).stores({
      ramadanPlans: '&id, updatedAt',
      ramadanGoals: '&id, updatedAt, hijriYear'
    });
  }
}

/** Tables holding the user's data: exported, imported, and later synchronised. */
export const SYNCED_TABLES = [
  'settings',
  'prayerLogs',
  'challenges',
  'challengeLogs',
  'goals',
  'dhikrCounters',
  'dhikrLogs',
  'journal',
  'favorites',
  'ramadanDays',
  'notificationPrefs',
  'ramadanPlans',
  'ramadanGoals'
] as const;

export type SyncedTableName = (typeof SYNCED_TABLES)[number];

export const db = new ZinaDatabase();

/** Untyped access to one of the user's tables, for generic code (backup, repository). */
export const syncedTable = (name: SyncedTableName) => db.table(name) as Table<Record<string, unknown>, string>;
