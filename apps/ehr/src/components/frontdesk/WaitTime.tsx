import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { WAIT_LEVEL_LABEL, formatDuration, minutesSince, waitLevel } from './format';

/** Re-renders its subscribers every 30 s so wait times stay current. */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/** Minutes since arrival with a text level ("On track", "Waiting", "Long wait"), so the color is never the only cue. */
export function WaitTime({ since, now }: { since?: string; now: number }) {
  const minutes = minutesSince(since, now);
  if (minutes == null) return null;
  const level = waitLevel(minutes);
  return (
    <span className={clsx('cc-wait', `cc-wait--${level}`)}>
      <span className="cc-wait__time">{formatDuration(minutes)}</span>
      <span className="cc-wait__level">{WAIT_LEVEL_LABEL[level]}</span>
    </span>
  );
}

/** Minutes the wait track spans end to end. Longer waits fill it. */
export const WAIT_BAR_SPAN = 30;

/**
 * Wait since arrival as a rounded track and a figure. The fill is true to the minutes waited (half
 * an hour fills the track) and eases to its new length as the clock moves; it is green under 10
 * minutes, amber under 25 and coral beyond. The level is written out for screen readers, so colour
 * is never the only cue.
 */
export function WaitBar({ since, now }: { since?: string; now: number }) {
  const minutes = minutesSince(since, now);
  if (minutes == null) return null;
  const level = waitLevel(minutes);
  const fill = Math.max(Math.min(minutes, WAIT_BAR_SPAN) / WAIT_BAR_SPAN, 0.04);
  return (
    <span className={clsx('cc-waitbar', `cc-waitbar--${level}`)}>
      <span className="cc-waitbar__track" aria-hidden>
        <span className="cc-waitbar__fill" style={{ width: `${fill * 100}%` }} />
      </span>
      <span className="cc-waitbar__figure">
        {formatDuration(minutes)}
        <span className="cc-visually-hidden">, {WAIT_LEVEL_LABEL[level]}</span>
      </span>
    </span>
  );
}
