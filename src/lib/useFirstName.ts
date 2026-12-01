import { useCallback, useSyncExternalStore } from 'react';
import { readPreference, writePreference } from './preferences';

const KEY = 'firstName';
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getSnapshot = () => readPreference(KEY) ?? '';

/** First name for the greeting. Device-only for now (no account yet). */
export function useFirstName(): [string, (value: string) => void] {
  const value = useSyncExternalStore(subscribe, getSnapshot, () => '');
  const setValue = useCallback((next: string) => {
    writePreference(KEY, next.slice(0, 40));
    listeners.forEach((listener) => listener());
  }, []);
  return [value, setValue];
}
