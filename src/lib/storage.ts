/**
 * Durable storage. Browsers may clear a site's data when space runs low,
 * unless the site asked for "persistent" storage. Safari gives home-screen
 * apps more durable storage. Asked only when the user presses the button.
 */
export type PersistenceStatus = 'granted' | 'notGranted' | 'unsupported';

export async function getPersistenceStatus(): Promise<PersistenceStatus> {
  if (!navigator.storage?.persisted) return 'unsupported';
  try {
    return (await navigator.storage.persisted()) ? 'granted' : 'notGranted';
  } catch {
    return 'unsupported';
  }
}

export async function requestPersistence(): Promise<PersistenceStatus> {
  if (!navigator.storage?.persist) return 'unsupported';
  try {
    return (await navigator.storage.persist()) ? 'granted' : 'notGranted';
  } catch {
    return 'notGranted';
  }
}
