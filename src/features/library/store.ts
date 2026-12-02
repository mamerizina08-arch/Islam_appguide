import { useLiveQuery } from 'dexie-react-hooks';
import type { Table } from 'dexie';
import { db, type SyncedRecord } from '../../data/db';
import { nowIso, saveRecord, softDelete } from '../../data/repository';

/**
 * The user's own marks on verified content: favourites, bookmarks, personal
 * notes on a verse, and reading history. They only store a reference
 * ("2:255", a hadith id), never a copy of the religious text.
 */
export type MarkKind = 'verse' | 'bookmark' | 'hadith' | 'verseNote' | 'history';

export interface Mark extends SyncedRecord {
  kind: MarkKind;
  ref: string;
  text?: string;
  at: string;
}

export const NOTE_MAX = 5000;
const HISTORY_MAX = 60;

const marks = () => db.favorites as unknown as Table<Mark, string>;
const idOf = (kind: MarkKind, ref: string) => `${kind}:${ref}`;

export async function getMark(kind: MarkKind, ref: string) {
  const mark = await marks().get(idOf(kind, ref));
  return mark && !mark.deletedAt ? mark : undefined;
}

export async function toggleMark(kind: 'verse' | 'bookmark' | 'hadith', ref: string, on: boolean) {
  if (on) await saveRecord<Mark>('favorites', { id: idOf(kind, ref), kind, ref, at: nowIso() });
  else if (await getMark(kind, ref)) await softDelete('favorites', idOf(kind, ref));
}

export async function setVerseNote(ref: string, text: string) {
  const clean = text.slice(0, NOTE_MAX);
  if (clean.trim()) await saveRecord<Mark>('favorites', { id: idOf('verseNote', ref), kind: 'verseNote', ref, text: clean, at: nowIso() });
  else if (await getMark('verseNote', ref)) await softDelete('favorites', idOf('verseNote', ref));
}

/** Remembers a reading (one entry per item, updated to the latest visit; the oldest are trimmed). */
export async function recordHistory(ref: string) {
  await saveRecord<Mark>('favorites', { id: idOf('history', ref), kind: 'history', ref, at: nowIso() });
  const all = (await marks().where('kind').equals('history').toArray()).filter((m) => !m.deletedAt).sort((a, b) => b.at.localeCompare(a.at));
  for (const old of all.slice(HISTORY_MAX)) await softDelete('favorites', old.id);
}

export async function listMarks(kind: MarkKind): Promise<Mark[]> {
  return (await marks().where('kind').equals(kind).toArray()).filter((m) => !m.deletedAt).sort((a, b) => b.at.localeCompare(a.at));
}

export const useMark = (kind: MarkKind, ref: string) => useLiveQuery(() => getMark(kind, ref).then((m) => m ?? null), [kind, ref]);
export const useMarks = (kind: MarkKind) => useLiveQuery(() => listMarks(kind), [kind]);

/** Last Quran verse opened, to resume reading. */
export function useLastQuranRead() {
  return useLiveQuery(async () => (await listMarks('history')).find((m) => m.ref.startsWith('quran:')) ?? null, []);
}

const VERSE = /^\d{1,3}:\d{1,3}$/;
export function validateMarkRecord(record: Record<string, unknown>): string | null {
  const kind = record.kind;
  const ref = String(record.ref ?? '');
  if (!['verse', 'bookmark', 'hadith', 'verseNote', 'history'].includes(kind as string)) return 'kind';
  if (record.id !== `${kind}:${ref}`) return 'id';
  if ((kind === 'verse' || kind === 'bookmark' || kind === 'verseNote') && !VERSE.test(ref)) return 'ref';
  if (kind === 'hadith' && !/^\d{1,8}$/.test(ref)) return 'ref';
  if (kind === 'history' && !/^(quran:\d{1,3}:\d{1,3}|hadith:\d{1,8})$/.test(ref)) return 'ref';
  if (kind === 'verseNote' && (typeof record.text !== 'string' || record.text.length > NOTE_MAX)) return 'text';
  if (typeof record.at !== 'string' || Number.isNaN(Date.parse(record.at))) return 'at';
  return null;
}
