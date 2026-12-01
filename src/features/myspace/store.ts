import { useLiveQuery } from 'dexie-react-hooks';
import type { Table } from 'dexie';
import { db, type SyncedRecord } from '../../data/db';
import { newId, saveRecord, softDelete } from '../../data/repository';
import { isValidDay } from '../../lib/days';

/**
 * Private writings. Personal duas are stored here, apart from any sourced
 * invocation (step 4), and are always displayed as "Personal".
 */
export const ENTRY_KINDS = ['journal', 'gratitude', 'intention', 'note', 'dua'] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];

export interface JournalEntry extends SyncedRecord {
  kind: EntryKind;
  title: string;
  body: string;
  entryDate: string;
}

export const TITLE_MAX = 200;
export const BODY_MAX = 20_000;

const entries = () => db.journal as unknown as Table<JournalEntry, string>;

export type EntryDraft = Pick<JournalEntry, 'kind' | 'title' | 'body' | 'entryDate'>;

export const isEmptyDraft = (draft: EntryDraft) => !draft.title.trim() && !draft.body.trim();

/** Creates (no id) or updates an entry. Returns the entry id. */
export async function saveEntry(id: string | null, draft: EntryDraft): Promise<string> {
  const clean = { ...draft, title: draft.title.slice(0, TITLE_MAX), body: draft.body.slice(0, BODY_MAX) };
  const saved = await saveRecord<JournalEntry>('journal', { ...clean, id: id ?? newId() });
  return saved.id;
}

export async function deleteEntry(id: string): Promise<void> {
  await softDelete('journal', id);
}

export async function getEntry(id: string): Promise<JournalEntry | undefined> {
  const entry = await entries().get(id);
  return entry && !entry.deletedAt ? entry : undefined;
}

const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase();

export async function listEntries(kind: EntryKind | 'all', query: string): Promise<JournalEntry[]> {
  const needle = normalize(query.trim());
  const all = (await entries().toArray()).filter((entry) => !entry.deletedAt && (kind === 'all' || entry.kind === kind));
  return all
    .filter((entry) => !needle || normalize(`${entry.title} ${entry.body}`).includes(needle))
    .sort((a, b) => b.entryDate.localeCompare(a.entryDate) || b.createdAt.localeCompare(a.createdAt));
}

export function useEntries(kind: EntryKind | 'all', query: string) {
  return useLiveQuery(() => listEntries(kind, query), [kind, query]);
}

export function validateEntryRecord(record: Record<string, unknown>): string | null {
  if (!(ENTRY_KINDS as readonly unknown[]).includes(record.kind)) return 'kind';
  if (typeof record.title !== 'string' || record.title.length > TITLE_MAX) return 'title';
  if (typeof record.body !== 'string' || record.body.length > BODY_MAX) return 'body';
  if (!isValidDay(record.entryDate)) return 'entryDate';
  return null;
}
