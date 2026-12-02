import { writePreference } from '../../lib/preferences';

/** After an import or an undo, every local record is sent again at the next sync. */
export function resetPushCursor() {
  writePreference('sync.pushedUntil', '');
}
