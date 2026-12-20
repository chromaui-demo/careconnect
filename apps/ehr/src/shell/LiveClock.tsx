import { useEffect, useState } from 'react';

export type ClockInput = Date | string | number;

function toDate(value: ClockInput): Date {
  return value instanceof Date ? value : new Date(value);
}

/** "Thu, Dec 17" and "9:41 AM", in the clinic's local time and the board's 12-hour format. */
export function clockParts(date: Date) {
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
  const day = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return { date: `${weekday}, ${day}`, time };
}

/**
 * The current minute, refreshed on the minute. Pass `fixed` to freeze it (stories, tests,
 * visual snapshots): the hook then never starts a timer.
 */
export function useMinuteClock(fixed?: ClockInput): Date {
  const [now, setNow] = useState(() => (fixed != null ? toDate(fixed) : new Date()));
  useEffect(() => {
    if (fixed != null) {
      setNow(toDate(fixed));
      return;
    }
    let timer: number | undefined;
    const tick = () => {
      const current = new Date();
      setNow(current);
      // Wake on the next minute boundary so the clock never shows a stale minute.
      timer = window.setTimeout(tick, 60_000 - (current.getSeconds() * 1000 + current.getMilliseconds()) + 20);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [fixed instanceof Date ? fixed.getTime() : fixed]); // eslint-disable-line react-hooks/exhaustive-deps
  return now;
}

export interface LiveClockProps {
  /** Freeze the clock at this moment. Omit to follow the real time, ticking each minute. */
  now?: ClockInput;
  className?: string;
}

/**
 * Clinic clock for the utility row: a live dot that pulses while the clock runs, the time in
 * tabular figures, then the day and date.
 */
export function LiveClock({ now, className }: LiveClockProps) {
  const current = useMinuteClock(now);
  const { date, time } = clockParts(current);
  const live = now == null;
  return (
    <p className={['ehr-clock', live && 'ehr-clock--live', className].filter(Boolean).join(' ')}>
      <span className="ehr-clock__dot" aria-hidden />
      <time className="ehr-clock__text" dateTime={current.toISOString()}>
        <span className="ehr-clock__time">{time}</span>
        <span className="ehr-clock__date">{date}</span>
      </time>
    </p>
  );
}
