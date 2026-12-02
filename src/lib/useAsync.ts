import { useEffect, useState } from 'react';

/** Loads data once per dependency change; exposes loading and error states. */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]): { data: T | undefined; error: boolean } {
  const [state, setState] = useState<{ data: T | undefined; error: boolean }>({ data: undefined, error: false });
  useEffect(() => {
    let alive = true;
    setState((s) => ({ data: s.data, error: false }));
    load().then(
      (data) => alive && setState({ data, error: false }),
      () => alive && setState({ data: undefined, error: true })
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}
