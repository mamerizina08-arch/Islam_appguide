import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { SupabaseConfig } from './config';

/** One row of public.user_records, as stored on the server. */
export interface RemoteRow {
  table_name: string;
  record_id: string;
  data: Record<string, unknown>;
  updated_at: string;
  deleted_at: string | null;
  server_updated_at: string;
}

export type PushItem = Omit<RemoteRow, 'server_updated_at'>;

/** What the sync engine needs from the server (a fake implements it in tests). */
export interface Remote {
  userId(): Promise<string | null>;
  push(items: PushItem[]): Promise<void>;
  pull(since: string | null, limit: number): Promise<RemoteRow[]>;
  /** Rows visible to the signed-in user that belong to someone else. Must always be 0. */
  foreignRowCount(): Promise<number>;
}

let cached: { key: string; client: SupabaseClient } | null = null;

export function supabaseFor(config: SupabaseConfig): SupabaseClient {
  const cacheKey = `${config.url}|${config.key}`;
  if (cached?.key !== cacheKey) {
    cached = {
      key: cacheKey,
      client: createClient(config.url, config.key, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'zina.auth' }
      })
    };
  }
  return cached.client;
}

const COLUMNS = 'table_name,record_id,data,updated_at,deleted_at,server_updated_at';

export function supabaseRemote(client: SupabaseClient): Remote {
  return {
    async userId() {
      const { data } = await client.auth.getSession();
      return data.session?.user.id ?? null;
    },
    async push(items) {
      if (items.length === 0) return;
      const { error } = await client.rpc('zina_push_records', { records: items });
      if (error) throw new Error(error.message);
    },
    async pull(since, limit) {
      let query = client.from('user_records').select(COLUMNS).order('server_updated_at', { ascending: true }).limit(limit);
      if (since) query = query.gt('server_updated_at', since);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []) as RemoteRow[];
    },
    async foreignRowCount() {
      const id = await this.userId();
      if (!id) return 0;
      const { count, error } = await client.from('user_records').select('record_id', { count: 'exact', head: true }).neq('user_id', id);
      if (error) throw new Error(error.message);
      return count ?? 0;
    }
  };
}

export type AnonCheck = 'blocked' | 'readable' | 'writable' | 'unreachable';

const isPermissionDenied = (error: { code?: string; message?: string } | null) =>
  Boolean(error && (error.code === '42501' || /permission denied/i.test(error.message ?? '')));

/**
 * Checks, without any account, that a visitor who is not signed in can neither
 * read nor write anything. Only a refusal FROM THE DATABASE counts as success:
 * a network failure gives "unreachable", never a false success.
 */
export async function checkAnonymousAccess(config: SupabaseConfig): Promise<AnonCheck> {
  const anon = createClient(config.url, config.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'zina.anon-check' } });
  const read = await anon.from('user_records').select('record_id').limit(1);
  if (read.error && !isPermissionDenied(read.error)) return 'unreachable';
  if (!read.error && (read.data ?? []).length > 0) return 'readable';
  const write = await anon.rpc('zina_push_records', { records: [] });
  if (!write.error) return 'writable';
  if (!isPermissionDenied(write.error) && !/not authenticated/i.test(write.error.message ?? '')) return 'unreachable';
  return 'blocked';
}
