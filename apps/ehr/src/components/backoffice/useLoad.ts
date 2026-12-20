import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from './format';

export interface LoadResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
  setData: (next: T) => void;
}

/**
 * Runs `fn` on mount and whenever it changes (wrap it in useCallback), keeps the
 * last data while reloading, and ignores responses from superseded requests.
 */
export function useLoad<T>(fn: () => Promise<T>): LoadResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError(null);
    fn()
      .then((result) => {
        if (!current) return;
        setData(result);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!current) return;
        setError(errorMessage(err, 'The server did not respond.'));
        setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [fn, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { data, loading, error, reload, setData };
}
