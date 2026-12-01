import { useSyncExternalStore } from 'react';
import { readPreference, writePreference } from './preferences';

/**
 * Appearance: Automatic (follows the device), Light or Dark.
 * A device preference, like the language: each device can have its own.
 * index.html applies it before the first paint, so there is no flash.
 */
export type ThemePreference = 'auto' | 'light' | 'dark';
export const THEME_OPTIONS: readonly ThemePreference[] = ['auto', 'light', 'dark'];

const KEY = 'theme';
const THEME_COLORS = { light: '#faf6f0', dark: '#1f1915' } as const;
const listeners = new Set<() => void>();

const isTheme = (value: unknown): value is ThemePreference => value === 'auto' || value === 'light' || value === 'dark';

export function getThemePreference(): ThemePreference {
  const stored = readPreference(KEY);
  return isTheme(stored) ? stored : 'auto';
}

/** Mirrors the preference on <html data-theme> and on the browser bar colour. */
export function applyTheme(preference: ThemePreference) {
  const root = document.documentElement;
  if (preference === 'auto') delete root.dataset.theme;
  else root.dataset.theme = preference;

  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    const scheme = meta.media.includes('dark') ? 'dark' : 'light';
    meta.content = preference === 'auto' ? THEME_COLORS[scheme] : THEME_COLORS[preference];
  });
}

export function setThemePreference(preference: ThemePreference) {
  writePreference(KEY, preference === 'auto' ? '' : preference);
  applyTheme(preference);
  listeners.forEach((listener) => listener());
}

export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getThemePreference,
    () => 'auto'
  );
}
