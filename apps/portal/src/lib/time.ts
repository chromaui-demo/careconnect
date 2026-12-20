import { useEffect, useState } from 'react';

/**
 * Every time-dependent view in the portal reads "now" through this type. Pages leave it out and
 * get the real clock; stories pass a fixed instant so their snapshots never change on their own.
 */
export type NowInput = Date | string | number;

/**
 * The API sends calendar days (a medication's run-out day) as YYYY-MM-DD. Read one as midday local
 * time so no time zone moves it to the day before or after; full timestamps pass through.
 */
export const dayAtNoon = (day: string) => (/^\d{4}-\d{2}-\d{2}$/.test(day) ? `${day}T12:00:00` : day);

/**
 * Midday of a calendar day (YYYY-MM-DD) in `timeZone`, or in the browser's zone when none is
 * given, so the day reads the same wherever the page runs. Full timestamps pass through.
 */
export function calendarNoon(day: string, timeZone?: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return new Date(day);
  if (!timeZone) return new Date(`${day}T12:00:00`);
  const [y, m, d] = day.split('-').map(Number);
  const utcNoon = Date.UTC(y, m - 1, d, 12);
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
      .formatToParts(new Date(utcNoon))
      .map((x) => [x.type, x.value]),
  );
  const zoneWallClock = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return new Date(utcNoon - (zoneWallClock - utcNoon));
}

export function resolveNow(now?: NowInput): Date {
  return now === undefined ? new Date() : new Date(now);
}

/**
 * The current time, re-read every `intervalMs` while the component is mounted. With a fixed
 * `now` it returns that instant and never ticks.
 */
export function useNow(now?: NowInput, intervalMs = 30_000): Date {
  const fixed = now === undefined ? undefined : new Date(now).getTime();
  const [tick, setTick] = useState(() => Date.now());

  useEffect(() => {
    if (fixed !== undefined) return;
    const id = window.setInterval(() => setTick(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [fixed, intervalMs]);

  return new Date(fixed ?? tick);
}

/** Days since the epoch for the calendar date of `d` in `timeZone` (default: the browser's zone). */
function calendarDay(d: Date, timeZone?: string): number {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    d,
  );
  const [y, m, day] = ymd.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, day) / 86_400_000);
}

export interface VisitCountdown {
  /** Sentence-case label, e.g. "In 2 days", "Today in 3 h 20 min", "Tomorrow". */
  label: string;
  /** The visit is later today (or has just started). */
  today: boolean;
  /** Less than an hour to go. */
  soon: boolean;
  /** The start time has passed. */
  started: boolean;
}

/** How long until a visit, in the words a patient would use. */
export function visitCountdown(start: Date, now: Date, timeZone?: string): VisitCountdown {
  const ms = start.getTime() - now.getTime();
  const days = calendarDay(start, timeZone) - calendarDay(now, timeZone);
  const minutes = Math.max(0, Math.round(ms / 60_000));

  if (ms <= 0) return { label: 'Started', today: true, soon: true, started: true };
  if (days <= 0) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    const span = h > 0 ? `${h} h${m ? ` ${m} min` : ''}` : `${Math.max(1, m)} min`;
    return { label: `Today in ${span}`, today: true, soon: minutes < 60, started: false };
  }
  if (days === 1) return { label: 'Tomorrow', today: false, soon: false, started: false };
  if (days < 14) return { label: `In ${days} days`, today: false, soon: false, started: false };
  return { label: `In ${Math.round(days / 7)} weeks`, today: false, soon: false, started: false };
}

/** "Good morning" / "Good afternoon" / "Good evening" for the hour of `now`. */
export function greeting(now: Date, timeZone?: string): string {
  const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(now));
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** The parts of a visit time that the sign sets as large figures. */
export function visitFigures(start: Date, timeZone?: string) {
  const part = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone, ...opts });
  const time = part({ hour: 'numeric', minute: '2-digit' }).formatToParts(start);
  return {
    weekday: part({ weekday: 'short' }).format(start),
    month: part({ month: 'short' }).format(start),
    day: part({ day: 'numeric' }).format(start),
    time: time
      .filter((p) => p.type !== 'dayPeriod')
      .map((p) => p.value)
      .join('')
      .trim(),
    period: time.find((p) => p.type === 'dayPeriod')?.value ?? '',
    zone:
      part({ timeZoneName: 'short' })
        .formatToParts(start)
        .find((p) => p.type === 'timeZoneName')?.value ?? '',
  };
}

/** Calendar days from `from` to `to` in `timeZone`: 0 the same day, 1 the next day. */
export function calendarDaysBetween(from: Date, to: Date, timeZone?: string): number {
  return calendarDay(to, timeZone) - calendarDay(from, timeZone);
}

/** "Just now", "12 min ago", "2 h ago", "Yesterday", "3 days ago", then the date. */
export function timeAgo(then: Date, now: Date, timeZone?: string): string {
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`;
  const days = calendarDaysBetween(then, now, timeZone);
  if (days <= 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return new Intl.DateTimeFormat('en-US', { timeZone, month: 'short', day: 'numeric' }).format(then);
}
