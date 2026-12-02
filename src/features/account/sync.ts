import { db, SYNCED_TABLES, syncedTable, type SyncedTableName } from '../../data/db';
import { validateRecord } from '../../data/backup';
import { readPreference, writePreference } from '../../lib/preferences';
import type { PushItem, Remote } from './remote';

/**
 * Local-first synchronisation.
 *  1. Safety: refuses to run if the signed-in account can see a single row
 *     belonging to someone else, or if this device's data belongs to another account.
 *  2. Push: local changes since the last push (the most recent version wins on the server).
 *  3. Pull: server changes since the last pull, each record checked like an import,
 *     and kept only if more recent than the local one.
 * Cursors are stored per account on this device.
 */
export type SyncErrorCode = 'notSignedIn' | 'otherAccount' | 'foreignRowsVisible' | 'network';

export class SyncError extends Error {
  constructor(public readonly code: SyncErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code);
  }
}

export interface SyncResult {
  pushed: number;
  pulled: number;
  ignored: number;
}

const PUSH_BATCH = 500;
const PULL_PAGE = 1000;
/** Re-reads a small window before the cursor, in case of slightly late server commits (merging is idempotent). */
const PULL_OVERLAP_MS = 5 * 60_000;
const PUSH_OVERLAP_MS = 10 * 60_000;

const key = (name: string) => `sync.${name}`;

export function syncOwner(): string | null {
  return readPreference(key('owner'));
}

export { resetPushCursor } from './syncCursor';

/** Forgets everything about synchronisation on this device (used when unlinking an account). */
export function forgetSyncState() {
  for (const name of ['owner', 'pushedUntil', 'pulledUntil', 'lastSyncAt', 'enabled', 'verifiedAt']) writePreference(key(name), '');
}

const shift = (iso: string, ms: number) => new Date(Date.parse(iso) - ms).toISOString();

export async function runSync(remote: Remote): Promise<SyncResult> {
  let userId: string | null;
  try {
    userId = await remote.userId();
  } catch (error) {
    throw new SyncError('network', String(error));
  }
  if (!userId) throw new SyncError('notSignedIn');
  const owner = syncOwner();
  if (owner && owner !== userId) throw new SyncError('otherAccount');

  let foreign: number;
  try {
    foreign = await remote.foreignRowCount();
  } catch (error) {
    throw new SyncError('network', String(error));
  }
  if (foreign > 0) throw new SyncError('foreignRowsVisible', String(foreign));
  if (!owner) writePreference(key('owner'), userId);

  const result: SyncResult = { pushed: 0, pulled: 0, ignored: 0 };

  // ---- Push ----
  const pushedUntil = readPreference(key('pushedUntil'));
  const threshold = pushedUntil ? shift(pushedUntil, PUSH_OVERLAP_MS) : '';
  const items: PushItem[] = [];
  let newest = pushedUntil ?? '';
  for (const name of SYNCED_TABLES) {
    const records = await syncedTable(name).toArray();
    for (const record of records) {
      const updatedAt = String(record.updatedAt);
      if (updatedAt <= threshold) continue;
      items.push({ table_name: name, record_id: String(record.id), data: record, updated_at: updatedAt, deleted_at: (record.deletedAt as string | null) ?? null });
      if (updatedAt > newest) newest = updatedAt;
    }
  }
  try {
    for (let i = 0; i < items.length; i += PUSH_BATCH) await remote.push(items.slice(i, i + PUSH_BATCH));
  } catch (error) {
    throw new SyncError('network', String(error));
  }
  result.pushed = items.length;
  if (newest) writePreference(key('pushedUntil'), newest);

  // ---- Pull ----
  let pulledUntil = readPreference(key('pulledUntil'));
  for (;;) {
    let rows;
    try {
      rows = await remote.pull(pulledUntil ? shift(pulledUntil, PULL_OVERLAP_MS) : null, PULL_PAGE);
    } catch (error) {
      throw new SyncError('network', String(error));
    }
    const fresh = pulledUntil ? rows.filter((row) => row.server_updated_at > shift(pulledUntil!, PULL_OVERLAP_MS)) : rows;
    await db.transaction('rw', SYNCED_TABLES.map(syncedTable), async () => {
      for (const row of fresh) {
        if (!(SYNCED_TABLES as readonly string[]).includes(row.table_name)) {
          result.ignored += 1;
          continue;
        }
        const name = row.table_name as SyncedTableName;
        const record = row.data;
        // A record from the server is checked exactly like a record from a backup file.
        if (record.id !== row.record_id || record.updatedAt !== row.updated_at || validateRecord(name, record) !== null) {
          result.ignored += 1;
          continue;
        }
        const local = await syncedTable(name).get(row.record_id);
        if (!local || String(record.updatedAt) > String(local.updatedAt)) {
          await syncedTable(name).put(record);
          result.pulled += 1;
        }
      }
    });
    const last = rows[rows.length - 1];
    if (last && (!pulledUntil || last.server_updated_at > pulledUntil)) pulledUntil = last.server_updated_at;
    if (pulledUntil) writePreference(key('pulledUntil'), pulledUntil);
    if (rows.length < PULL_PAGE) break;
  }

  writePreference(key('lastSyncAt'), new Date().toISOString());
  return result;
}
