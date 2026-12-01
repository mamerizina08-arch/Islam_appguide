import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { afterEach, vi } from 'vitest';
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
