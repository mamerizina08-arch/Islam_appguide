import { db, syncedTable, type SyncedRecord, type SyncedTableName } from './db';

export const nowIso = () => new Date().toISOString();

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  // Fallback for older browsers: RFC 4122 v4 from getRandomValues.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const table = syncedTable;

/**
 * Creates or updates a record. Base fields are managed here, never by callers,
 * so that every change is dated consistently for backups and synchronisation.
 */
export async function saveRecord<T extends SyncedRecord>(
  name: SyncedTableName,
  data: Omit<T, 'createdAt' | 'updatedAt' | 'deletedAt'> & Partial<Pick<T, 'id'>>
): Promise<T> {
  const target = table(name);
  return db.transaction('rw', target, async () => {
    const now = nowIso();
    const id = (data.id as string | undefined) ?? newId();
    const existing = (await target.get(id)) as unknown as T | undefined;
    const record = {
      ...existing,
      ...data,
      id,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      deletedAt: null
    } as unknown as T;
    await target.put(record as unknown as Record<string, unknown>);
    return record;
  });
}

/** "Soft" deletion: the record is hidden but kept with a date, so other devices can learn it was deleted. */
export async function softDelete(name: SyncedTableName, id: string): Promise<void> {
  const now = nowIso();
  await table(name).update(id, { deletedAt: now, updatedAt: now });
}

export async function getActive<T extends SyncedRecord>(name: SyncedTableName, id: string): Promise<T | undefined> {
  const record = (await table(name).get(id)) as unknown as T | undefined;
  return record && !record.deletedAt ? record : undefined;
}

export async function listActive<T extends SyncedRecord>(name: SyncedTableName): Promise<T[]> {
  const all = (await table(name).toArray()) as unknown as T[];
  return all.filter((record) => !record.deletedAt);
}
