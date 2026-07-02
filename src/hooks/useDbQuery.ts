import { useCallback, useEffect, useRef, useState } from 'react';
import { useDbVersion } from '@/store/dbVersion';

/**
 * Runs an async DB query and re-runs it whenever the global DB version bumps
 * (i.e. after any mutation) or the deps change.
 */
export function useDbQuery<T>(query: () => Promise<T>, deps: readonly unknown[] = []): {
  data: T | null;
  loading: boolean;
  reload: () => void;
} {
  const version = useDbVersion((s) => s.version);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const queryRef = useRef(query);
  queryRef.current = query;

  useEffect(() => {
    let cancelled = false;
    queryRef
      .current()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        console.error('[useDbQuery]', err);
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, tick, ...deps]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, reload };
}
