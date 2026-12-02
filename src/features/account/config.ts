import { readPreference, writePreference } from '../../lib/preferences';

/**
 * Connection settings for the user's own Supabase project. Stored on this
 * device only (never synchronised, never exported). Only the project address
 * and its PUBLIC key are accepted: a secret key is always refused.
 */
export interface SupabaseConfig {
  url: string;
  key: string;
  projectRef: string;
}

export type ConfigError = 'urlInvalid' | 'urlNotSupabase' | 'keyEmpty' | 'keySecret' | 'keyInvalid' | 'keyOtherProject';

const URL_KEY = 'supabase.url';
const KEY_KEY = 'supabase.key';

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1]!.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(padded)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function validateConfig(rawUrl: string, rawKey: string): { ok: true; config: SupabaseConfig } | { ok: false; field: 'url' | 'key'; error: ConfigError } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, field: 'url', error: 'urlInvalid' };
  }
  const match = /^([a-z0-9]{10,40})\.supabase\.co$/.exec(parsed.hostname);
  if (parsed.protocol !== 'https:' || !match || (parsed.pathname !== '/' && parsed.pathname !== '')) {
    return { ok: false, field: 'url', error: match ? 'urlInvalid' : 'urlNotSupabase' };
  }
  const projectRef = match[1]!;

  const key = rawKey.trim();
  if (!key) return { ok: false, field: 'key', error: 'keyEmpty' };
  if (key.startsWith('sb_secret_')) return { ok: false, field: 'key', error: 'keySecret' };
  if (key.startsWith('sb_publishable_')) {
    if (!/^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(key)) return { ok: false, field: 'key', error: 'keyInvalid' };
  } else {
    const payload = decodeJwtPayload(key);
    if (!payload) return { ok: false, field: 'key', error: 'keyInvalid' };
    if (payload.role === 'service_role') return { ok: false, field: 'key', error: 'keySecret' };
    if (payload.role !== 'anon') return { ok: false, field: 'key', error: 'keyInvalid' };
    if (typeof payload.ref === 'string' && payload.ref !== projectRef) return { ok: false, field: 'key', error: 'keyOtherProject' };
  }
  return { ok: true, config: { url: `https://${projectRef}.supabase.co`, key, projectRef } };
}

export function readConfig(): SupabaseConfig | null {
  const url = readPreference(URL_KEY);
  const key = readPreference(KEY_KEY);
  if (!url || !key) return null;
  const result = validateConfig(url, key);
  return result.ok ? result.config : null;
}

export function saveConfig(config: SupabaseConfig | null) {
  writePreference(URL_KEY, config?.url ?? '');
  writePreference(KEY_KEY, config?.key ?? '');
}
