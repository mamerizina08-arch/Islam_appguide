import { useSyncExternalStore } from 'react';
import { SYNCED_TABLES, db } from '../../data/db';
import { readPreference, writePreference } from '../../lib/preferences';
import { readConfig } from './config';
import { supabaseFor, supabaseRemote } from './remote';
import { runSync, SyncError, type SyncErrorCode } from './sync';

/**
 * Runs the synchronisation automatically — only when it has been turned on
 * after the safety checks: at start, when the connection comes back, when the
 * app comes back to the foreground, a few seconds after a local change, and
 * every 5 minutes while open. Never two at the same time.
 */
export interface SyncStatus {
  state: 'off' | 'idle' | 'syncing' | 'offline' | 'error';
  lastSyncAt: string | null;
  error: SyncErrorCode | null;
}

let status: SyncStatus = { state: 'off', lastSyncAt: readPreference('sync.lastSyncAt'), error: null };
const listeners = new Set<() => void>();
const setStatus = (next: Partial<SyncStatus>) => {
  status = { ...status, ...next };
  listeners.forEach((l) => l());
};

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
    () => status
  );
}

export const isSyncEnabled = () => readPreference('sync.enabled') === 'yes' && Boolean(readPreference('sync.verifiedAt'));

export function setSyncEnabled(enabled: boolean) {
  writePreference('sync.enabled', enabled ? 'yes' : '');
  setStatus({ state: enabled ? 'idle' : 'off', error: null });
  if (enabled) void syncNow();
}

let running: Promise<void> | null = null;
let applyingRemote = false;

export function syncNow(): Promise<void> {
  if (running) return running;
  const config = readConfig();
  if (!config || !isSyncEnabled()) {
    setStatus({ state: 'off' });
    return Promise.resolve();
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    setStatus({ state: 'offline' });
    return Promise.resolve();
  }
  setStatus({ state: 'syncing', error: null });
  running = (async () => {
    try {
      applyingRemote = true;
      await runSync(supabaseRemote(supabaseFor(config)));
      setStatus({ state: 'idle', lastSyncAt: readPreference('sync.lastSyncAt'), error: null });
    } catch (error) {
      const code = error instanceof SyncError ? error.code : 'network';
      // A safety problem turns synchronisation off until the user looks at it.
      if (code === 'foreignRowsVisible' || code === 'otherAccount') writePreference('sync.enabled', '');
      setStatus({ state: code === 'network' ? 'offline' : 'error', error: code });
    } finally {
      applyingRemote = false;
      running = null;
    }
  })();
  return running;
}

let timer: ReturnType<typeof setTimeout> | null = null;
function scheduleSoon() {
  if (applyingRemote || !isSyncEnabled()) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), 3000);
}

let started = false;
/** Starts the automatic triggers once (called by the app shell). */
export function startSyncManager() {
  if (started) return;
  started = true;
  for (const name of SYNCED_TABLES) {
    const table = db.table(name);
    table.hook('creating', () => scheduleSoon());
    table.hook('updating', () => scheduleSoon());
    table.hook('deleting', () => scheduleSoon());
  }
  window.addEventListener('online', () => void syncNow());
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void syncNow());
  setInterval(() => document.visibilityState === 'visible' && void syncNow(), 5 * 60_000);
  setStatus({ state: isSyncEnabled() ? 'idle' : 'off' });
  void syncNow();
}
