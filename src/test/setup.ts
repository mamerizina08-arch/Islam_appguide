import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup } from '@testing-library/react';
import i18n from '../i18n';
import { deleteAllLocalData } from '../data/backup';

afterEach(async () => {
  cleanup();
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  await deleteAllLocalData();
  await i18n.changeLanguage('fr');
});

// jsdom does not implement scrolling.
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

/** Serves the app's own static files (verified content, city list) from public/, like the real server. */
export function servePublicFiles(url: string): Response | null {
  const path = String(url).replace(/^https?:\/\/[^/]+/, '');
  if (!path.startsWith('/content/') && !path.startsWith('/data/')) return null;
  try {
    return new Response(readFileSync(resolve(process.cwd(), 'public', `.${path}`)), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch {
    return new Response('', { status: 404 });
  }
}
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => servePublicFiles(String(input)) ?? realFetch(input, init)) as typeof fetch;
