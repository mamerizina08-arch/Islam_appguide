/**
 * Small device-only preferences (language, first name for the greeting).
 * Browser storage can be unavailable (private mode, blocked storage), so every
 * access is guarded and the app keeps working with defaults.
 * Personal data (prayers, journal, goals…) will NOT live here: it moves to the
 * secured, private database in step 3.
 */
const PREFIX = 'zina.';

export function readPreference(key: string): string | null {
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export function writePreference(key: string, value: string) {
  try {
    if (value === '') window.localStorage.removeItem(PREFIX + key);
    else window.localStorage.setItem(PREFIX + key, value);
  } catch {
    // Storage unavailable: the choice applies for this session only.
  }
}
