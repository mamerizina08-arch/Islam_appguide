import { beforeEach, describe, expect, it } from 'vitest';
import { runSync, SyncError, syncOwner, forgetSyncState } from '../features/account/sync';
import { validateConfig } from '../features/account/config';
import type { PushItem, Remote, RemoteRow } from '../features/account/remote';
import { db, type PrayerLog } from '../data/db';
import { saveRecord, softDelete } from '../data/repository';
import { createBackup, deleteAllLocalData, importBackup, parseBackup } from '../data/backup';
import { updateSettings, getSettings } from '../data/settings';

/** In-memory server with the same rules as the real one: per-user rows, most recent version wins. */
class FakeServer {
  rows = new Map<string, RemoteRow & { user_id: string }>();
  clock = Date.parse('2026-12-01T00:00:00Z');
  leak = 0;
  pageLimitSeen: number[] = [];
  now() {
    this.clock += 1000;
    return new Date(this.clock).toISOString();
  }
  write(user: string, item: PushItem) {
    const id = `${user}|${item.table_name}|${item.record_id}`;
    const existing = this.rows.get(id);
    if (existing && !(item.updated_at > existing.updated_at)) return;
    this.rows.set(id, { ...structuredClone(item), user_id: user, server_updated_at: this.now() });
  }
  remoteFor(user: string | null): Remote {
    return {
      userId: async () => user,
      push: async (items) => items.forEach((item) => this.write(user!, item)),
      pull: async (since, limit) => {
        this.pageLimitSeen.push(limit);
        return [...this.rows.values()]
          .filter((r) => r.user_id === user && (!since || r.server_updated_at > since))
          .sort((a, b) => a.server_updated_at.localeCompare(b.server_updated_at))
          .slice(0, limit)
          .map(({ user_id: _user, ...row }) => structuredClone(row));
      },
      foreignRowCount: async () => this.leak
    };
  }
}

const ME = 'user-me';
const log = (date: string, done: PrayerLog['done']) => saveRecord<PrayerLog>('prayerLogs', { id: date, date, done });

let server: FakeServer;
beforeEach(() => {
  server = new FakeServer();
  forgetSyncState();
});

describe('synchronisation', () => {
  it('sends local data at the first sync and links this device to the account', async () => {
    await updateSettings({ firstName: 'Amina' });
    await log('2026-12-01', ['fajr']);
    const result = await runSync(server.remoteFor(ME));
    expect(result.pushed).toBe(2);
    expect(syncOwner()).toBe(ME);
    expect([...server.rows.values()].map((r) => r.table_name).sort()).toEqual(['prayerLogs', 'settings']);
  });

  it('brings changes made on another device', async () => {
    await runSync(server.remoteFor(ME));
    const now = new Date().toISOString();
    server.write(ME, { table_name: 'prayerLogs', record_id: '2026-12-02', data: { id: '2026-12-02', date: '2026-12-02', done: ['asr'], createdAt: now, updatedAt: now, deletedAt: null }, updated_at: now, deleted_at: null });
    const result = await runSync(server.remoteFor(ME));
    expect(result.pulled).toBe(1);
    expect((await db.prayerLogs.get('2026-12-02'))?.done).toEqual(['asr']);
  });

  it('keeps the most recent version of an item, whichever side it is on', async () => {
    const old = await log('2026-12-01', ['fajr']);
    await runSync(server.remoteFor(ME));
    // Another device changes it later…
    const later = new Date(Date.parse(old.updatedAt) + 2).toISOString();
    await new Promise((r) => setTimeout(r, 5));
    server.write(ME, { table_name: 'prayerLogs', record_id: '2026-12-01', data: { ...old, done: ['fajr', 'isha'], updatedAt: later }, updated_at: later, deleted_at: null });
    await runSync(server.remoteFor(ME));
    expect((await db.prayerLogs.get('2026-12-01'))?.done).toEqual(['fajr', 'isha']);
    // …then this device changes it again, even later.
    await new Promise((r) => setTimeout(r, 5));
    await log('2026-12-01', ['dhuhr']);
    await runSync(server.remoteFor(ME));
    expect((server.rows.get(`${ME}|prayerLogs|2026-12-01`)?.data as { done: string[] }).done).toEqual(['dhuhr']);
  });

  it('propagates deletions', async () => {
    await log('2026-12-01', ['fajr']);
    await runSync(server.remoteFor(ME));
    await softDelete('prayerLogs', '2026-12-01');
    await runSync(server.remoteFor(ME));
    expect(server.rows.get(`${ME}|prayerLogs|2026-12-01`)?.deleted_at).not.toBeNull();
  });

  it('ignores a record from the server that fails the same checks as an import', async () => {
    await runSync(server.remoteFor(ME));
    const now = new Date().toISOString();
    server.write(ME, { table_name: 'prayerLogs', record_id: '2026-12-05', data: { id: '2026-12-05', date: '2026-12-05', done: ['not-a-prayer'], createdAt: now, updatedAt: now, deletedAt: null }, updated_at: now, deleted_at: null });
    server.write(ME, { table_name: 'unknownTable', record_id: 'x', data: { id: 'x', createdAt: now, updatedAt: now, deletedAt: null }, updated_at: now, deleted_at: null });
    const result = await runSync(server.remoteFor(ME));
    expect(result.ignored).toBe(2);
    expect(await db.prayerLogs.get('2026-12-05')).toBeUndefined();
  });

  it('refuses to run if the account can see a single row of someone else', async () => {
    await log('2026-12-01', ['fajr']);
    server.leak = 1;
    await expect(runSync(server.remoteFor(ME))).rejects.toSatisfy((e: unknown) => e instanceof SyncError && e.code === 'foreignRowsVisible');
    expect(server.rows.size).toBe(0);
  });

  it('refuses to mix this device’s data with another account', async () => {
    await runSync(server.remoteFor(ME));
    await log('2026-12-01', ['fajr']);
    await expect(runSync(server.remoteFor('someone-else'))).rejects.toSatisfy((e: unknown) => e instanceof SyncError && e.code === 'otherAccount');
    expect([...server.rows.values()].some((r) => r.user_id === 'someone-else')).toBe(false);
  });

  it('does nothing without a signed-in account', async () => {
    await expect(runSync(server.remoteFor(null))).rejects.toSatisfy((e: unknown) => e instanceof SyncError && e.code === 'notSignedIn');
  });

  it('sends imported records again after an import, even if they are older', async () => {
    await updateSettings({ firstName: 'Avant' });
    const file = JSON.stringify(await createBackup());
    await runSync(server.remoteFor(ME));
    await deleteAllLocalData();
    server.rows.clear();
    await importBackup(await parseBackup(file), 'replace');
    const result = await runSync(server.remoteFor(ME));
    expect(result.pushed).toBeGreaterThan(0);
    expect(server.rows.get(`${ME}|settings|user`)).toBeDefined();
  });

  it('pulls large histories page by page', async () => {
    await runSync(server.remoteFor(ME));
    const base = Date.parse('2026-01-01T00:00:00Z');
    for (let i = 0; i < 1203; i += 1) {
      const date = new Date(base + i * 86_400_000).toISOString().slice(0, 10);
      const at = new Date().toISOString();
      server.write(ME, { table_name: 'prayerLogs', record_id: date, data: { id: date, date, done: ['fajr'], createdAt: at, updatedAt: at, deletedAt: null }, updated_at: at, deleted_at: null });
    }
    const result = await runSync(server.remoteFor(ME));
    expect(result.pulled).toBe(1203);
    expect(await db.prayerLogs.count()).toBe(1203);
    expect(server.pageLimitSeen.every((n) => n === 1000)).toBe(true);
  });

  it('a pulled setting reaches the app', async () => {
    await runSync(server.remoteFor(ME));
    const now = new Date(Date.now() + 1000).toISOString();
    server.write(ME, { table_name: 'settings', record_id: 'user', data: { id: 'user', firstName: 'Depuis l’iPad', createdAt: now, updatedAt: now, deletedAt: null }, updated_at: now, deleted_at: null });
    await runSync(server.remoteFor(ME));
    expect((await getSettings()).firstName).toBe('Depuis l’iPad');
  });
});

describe('connection settings', () => {
  const jwt = (payload: object) => `x.${btoa(JSON.stringify(payload)).replace(/=+$/, '')}.y`;

  it('accepts a project address with its public key', () => {
    expect(validateConfig('https://abcdefghijklmnopqrst.supabase.co', 'sb_publishable_abcdefghijklmnop')).toMatchObject({ ok: true, config: { projectRef: 'abcdefghijklmnopqrst' } });
    expect(validateConfig('https://abcdefghijklmnopqrst.supabase.co/', jwt({ role: 'anon', ref: 'abcdefghijklmnopqrst' })).ok).toBe(true);
  });

  it('always refuses a secret key', () => {
    expect(validateConfig('https://abcdefghijklmnopqrst.supabase.co', 'sb_secret_abcdefghijklmnop')).toMatchObject({ ok: false, error: 'keySecret' });
    expect(validateConfig('https://abcdefghijklmnopqrst.supabase.co', jwt({ role: 'service_role', ref: 'abcdefghijklmnopqrst' }))).toMatchObject({ ok: false, error: 'keySecret' });
  });

  it('refuses other addresses and keys of another project', () => {
    expect(validateConfig('http://abcdefghijklmnopqrst.supabase.co', 'sb_publishable_abcdefghijklmnop')).toMatchObject({ ok: false, field: 'url' });
    expect(validateConfig('https://evil.example.com', 'sb_publishable_abcdefghijklmnop')).toMatchObject({ ok: false, error: 'urlNotSupabase' });
    expect(validateConfig('https://abcdefghijklmnopqrst.supabase.co', jwt({ role: 'anon', ref: 'zzzzzzzzzzzzzzzzzzzz' }))).toMatchObject({ ok: false, error: 'keyOtherProject' });
    expect(validateConfig('https://abcdefghijklmnopqrst.supabase.co', 'hello')).toMatchObject({ ok: false, error: 'keyInvalid' });
  });
});
