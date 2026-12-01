import { useEffect, useState } from 'react';

/**
 * Shows a toggle's new state immediately, before the database write is
 * confirmed, then follows the database again as soon as its value changes.
 */
export function useOptimisticValue<T>(stored: T): [T, (value: T) => void] {
  const [override, setOverride] = useState<{ value: T } | null>(null);
  useEffect(() => setOverride(null), [stored]);
  return [override ? override.value : stored, (value: T) => setOverride({ value })];
}
