import { useEffect, useState } from 'react';
import { toDate, type Now } from './time';

/**
 * The current time for time-dependent UI. Pass a fixed `now` (stories, tests)
 * to freeze it; leave it unset to follow the real clock, re-rendering every
 * `intervalMs`.
 */
export function useNow(now?: Now, intervalMs = 30_000): Date {
  const fixed = now !== undefined;
  const [tick, setTick] = useState(() => toDate(now));
  useEffect(() => {
    if (fixed) return;
    const id = setInterval(() => setTick(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [fixed, intervalMs]);
  return fixed ? toDate(now) : tick;
}
