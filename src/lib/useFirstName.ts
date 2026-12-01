import { useSettings } from '../data/settings';

/** First name for the greeting, stored with the user's data on this device. */
export function useFirstName(): string {
  return useSettings()?.firstName.trim() ?? '';
}
