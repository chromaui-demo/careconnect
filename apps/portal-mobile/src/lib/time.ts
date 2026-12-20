// Time-dependent copy goes through one injectable clock so stories and tests
// can pass a fixed `now` and render the same thing on every run.

export type Now = Date | string | number;

export function toDate(now: Now | undefined): Date {
  return now === undefined ? new Date() : new Date(now);
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const DAY = 24 * 60 * 60 * 1000;

/**
 * A short relative label for a visit, measured from `now`:
 * "Starting now", "In 25 min", "In 3 hr", "Today", "Tomorrow", "In 2 days",
 * "In 3 weeks", or "Past" once it has started more than 15 minutes ago.
 */
export function relativeVisitLabel(iso: string, now: Now): string {
  const at = new Date(iso);
  const from = toDate(now);
  const diffMin = Math.round((at.getTime() - from.getTime()) / 60000);
  if (diffMin < -15) return 'Past';
  if (diffMin <= 5) return 'Starting now';
  if (diffMin < 60) return `In ${diffMin} min`;
  const days = Math.round((startOfDay(at) - startOfDay(from)) / DAY);
  if (days === 0) {
    if (diffMin >= 6 * 60) return 'Today';
    const h = Math.floor(diffMin / 60);
    const m = diffMin % 60;
    return `In ${h} hr${m ? ` ${m} min` : ''}`;
  }
  if (days === 1) return 'Tomorrow';
  if (days < 14) return `In ${days} days`;
  return `In ${Math.round(days / 7)} weeks`;
}
