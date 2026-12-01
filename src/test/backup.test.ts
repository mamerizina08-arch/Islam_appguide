import { describe, expect, it, vi } from 'vitest';
import { db, type PrayerLog, type UserSettings } from '../data/db';
import { getActive, listActive, saveRecord, softDelete } from '../data/repository';
import {
  BackupError,
  canonicalJson,
  createBackup,
  deleteAllLocalData,
  getLastImportSnapshot,
  importBackup,
  parseBackup,
  undoLastImport,
  type Backup
} from '../data/backup';
import { getSettings, migrateLegacyPreferences, updateSettings } from '../data/settings';

const savePrayerLog = (date: string, done: PrayerLog['done']) => saveRecord<PrayerLog>('prayerLogs', { id: date, date, done });

const serialize = async () => JSON.stringify(await createBackup());

async function expectBackupError(text: string, code: string) {
  await expect(parseBackup(text)).rejects.toSatisfy((error: unknown) => error instanceof BackupError && error.code === code);
}

describe('repository', () => {
  it('manages creation and modification dates itself', async () => {
    const created = await savePrayerLog('2026-12-01', ['fajr']);
    expect(created.createdAt).toBe(created.updatedAt);
    expect(created.deletedAt).toBeNull();

    await new Promise((resolve) => setTimeout(resolve, 5));
    const updated = await savePrayerLog('2026-12-01', ['fajr', 'dhuhr']);
    expect(updated.createdAt).toBe(created.createdAt);
    expect(updated.updatedAt > created.updatedAt).toBe(true);
  });

  it('soft-deletes: the record is hidden but kept with a date', async () => {
    await savePrayerLog('2026-12-01', ['fajr']);
    await softDelete('prayerLogs', '2026-12-01');
    expect(await getActive('prayerLogs', '2026-12-01')).toBeUndefined();
    expect(await listActive('prayerLogs')).toHaveLength(0);
    expect((await db.prayerLogs.get('2026-12-01'))?.deletedAt).not.toBeNull();
  });
});

describe('export and import', () => {
  it('restores exactly the same data after export → delete everything → import', async () => {
    await updateSettings({ firstName: 'Amina' });
    await savePrayerLog('2026-12-01', ['fajr', 'asr']);
    await savePrayerLog('2026-11-30', []);
    await softDelete('prayerLogs', '2026-11-30');
    const before = await createBackup();

    await deleteAllLocalData();
    expect((await createBackup()).counts.settings).toBe(0);

    await importBackup(await parseBackup(JSON.stringify(before)), 'replace');
    const after = await createBackup();
    expect(after.tables).toEqual(before.tables);
    expect(after.checksum).toBe(before.checksum);
    expect((await getSettings()).firstName).toBe('Amina');
  });

  it('merge keeps, for each item, the most recent version and adds new ones', async () => {
    await savePrayerLog('2026-12-01', ['fajr']);
    await savePrayerLog('2026-12-02', ['fajr']);
    const file = await parseBackup(await serialize());

    await new Promise((resolve) => setTimeout(resolve, 5));
    await savePrayerLog('2026-12-01', ['fajr', 'dhuhr']); // newer on the device
    await db.prayerLogs.delete('2026-12-02'); // missing on the device
    await savePrayerLog('2026-12-03', ['isha']); // only on the device

    const result = await importBackup(file, 'merge');
    expect(result).toEqual({ added: 1, updated: 0, kept: 1 });
    expect((await db.prayerLogs.get('2026-12-01'))?.done).toEqual(['fajr', 'dhuhr']);
    expect(await db.prayerLogs.get('2026-12-02')).toBeDefined();
    expect(await db.prayerLogs.get('2026-12-03')).toBeDefined();
  });

  it('merge takes the file version when it is more recent', async () => {
    await savePrayerLog('2026-12-01', ['fajr']);
    const old = await serialize();
    await new Promise((resolve) => setTimeout(resolve, 5));
    await savePrayerLog('2026-12-01', ['fajr', 'isha']);
    const recent = await parseBackup(await serialize());
    await importBackup(await parseBackup(old), 'replace');

    const result = await importBackup(recent, 'merge');
    expect(result.updated).toBe(1);
    expect((await db.prayerLogs.get('2026-12-01'))?.done).toEqual(['fajr', 'isha']);
  });

  it('replace makes the device data exactly the file data', async () => {
    await savePrayerLog('2026-12-01', ['fajr']);
    const file = await parseBackup(await serialize());
    await savePrayerLog('2026-12-05', ['asr']);
    await importBackup(file, 'replace');
    expect(await db.prayerLogs.get('2026-12-05')).toBeUndefined();
    expect(await db.prayerLogs.count()).toBe(1);
  });

  it('can undo the last import', async () => {
    await updateSettings({ firstName: 'Avant' });
    const otherDevice: Backup = JSON.parse(await serialize());
    otherDevice.tables.settings[0]!.firstName = 'Après';
    otherDevice.checksum = null;
    await importBackup(await parseBackup(JSON.stringify(otherDevice)), 'replace');
    expect((await getSettings()).firstName).toBe('Après');
    expect(await getLastImportSnapshot()).toBeDefined();

    expect(await undoLastImport()).toBe(true);
    expect((await getSettings()).firstName).toBe('Avant');
    expect(await getLastImportSnapshot()).toBeUndefined();
  });

  it('is all-or-nothing: if writing fails midway, nothing changes', async () => {
    await updateSettings({ firstName: 'Intacte' });
    await savePrayerLog('2026-12-01', ['fajr']);
    const before = await createBackup();
    const file = await parseBackup(JSON.stringify({ ...before, checksum: null, tables: { ...before.tables, prayerLogs: [] } }));

    // Simulate a storage failure while writing the "goals" table, after earlier tables were already cleared.
    const tableProto = Object.getPrototypeOf(db.goals) as { bulkPut: (...args: unknown[]) => unknown };
    const original = tableProto.bulkPut;
    const spy = vi.spyOn(tableProto, 'bulkPut').mockImplementation(function (this: { name: string }, ...args: unknown[]) {
      if (this.name === 'goals') return Promise.reject(new Error('disk full'));
      return original.apply(this, args);
    });
    await expect(importBackup(file, 'replace')).rejects.toThrow('disk full');
    spy.mockRestore();

    expect((await createBackup()).tables).toEqual(before.tables);
    expect(await getLastImportSnapshot()).toBeUndefined();
  });
});

describe('backup file checks (nothing is changed when a file is refused)', () => {
  it('refuses files that are not JSON or not Zina backups', async () => {
    await expectBackupError('not json {', 'notJson');
    await expectBackupError(JSON.stringify({ hello: 'world' }), 'notZina');
  });

  it('refuses backups from a newer version of the app', async () => {
    const backup = JSON.parse(await serialize());
    backup.version = 99;
    await expectBackupError(JSON.stringify(backup), 'newerVersion');
  });

  it('refuses invalid records', async () => {
    await savePrayerLog('2026-12-01', ['fajr']);
    const backup = JSON.parse(await serialize());
    backup.checksum = null;

    const badPrayer = structuredClone(backup);
    badPrayer.tables.prayerLogs[0].done = ['fajr', 'not-a-prayer'];
    await expectBackupError(JSON.stringify(badPrayer), 'invalidStructure');

    const badDate = structuredClone(backup);
    badDate.tables.prayerLogs[0].updatedAt = 'yesterday';
    await expectBackupError(JSON.stringify(badDate), 'invalidStructure');

    const duplicate = structuredClone(backup);
    duplicate.tables.prayerLogs.push(duplicate.tables.prayerLogs[0]);
    await expectBackupError(JSON.stringify(duplicate), 'invalidStructure');
  });

  it('detects a file altered after its creation (checksum)', async () => {
    await updateSettings({ firstName: 'Amina' });
    const backup = JSON.parse(await serialize());
    backup.tables.settings[0].firstName = 'Modifié';
    await expectBackupError(JSON.stringify(backup), 'checksumMismatch');
  });

  it('computes the same checksum whatever the order of keys', () => {
    expect(canonicalJson({ b: 1, a: [{ d: 2, c: 3 }] })).toBe(canonicalJson({ a: [{ c: 3, d: 2 }], b: 1 }));
  });
});

describe('settings', () => {
  it('moves the first name from the old browser storage into the database, once', async () => {
    window.localStorage.setItem('zina.firstName', 'Amina');
    await migrateLegacyPreferences();
    expect((await getSettings()).firstName).toBe('Amina');
    expect(window.localStorage.getItem('zina.firstName')).toBeNull();
    const stored = (await db.settings.get('user')) as UserSettings;
    expect(stored.id).toBe('user');
  });

  it('deleting all data empties every table', async () => {
    await updateSettings({ firstName: 'Amina' });
    await savePrayerLog('2026-12-01', ['fajr']);
    await deleteAllLocalData();
    const backup = await createBackup();
    expect(Object.values(backup.tables).every((records) => records.length === 0)).toBe(true);
  });
});
