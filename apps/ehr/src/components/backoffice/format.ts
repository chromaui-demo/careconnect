const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const currencyWhole = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
const monthFmt = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });
const percentFmt = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 0 });

/** "$1,300.00". Non-numbers read as an em dash rather than "$NaN". */
export function formatCurrency(value: number | string | null | undefined): string {
  const n = Number(value);
  return value === null || value === undefined || Number.isNaN(n) ? '—' : currency.format(n);
}

/** "$1,300" for chart axes and stat tiles where cents add noise. */
export function formatCurrencyWhole(value: number): string {
  return currencyWhole.format(value);
}

export function formatPercent(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : percentFmt.format(value);
}

/** Date-only strings ("1960-01-01") are calendar dates, not UTC midnights: read them in local time. */
function toDate(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
}

/** SQLite's datetime('now') has no zone ("2026-12-18 17:00:00") and is UTC. */
function parse(value: string): Date {
  return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(value) ? new Date(value.replace(' ', 'T') + 'Z') : toDate(value);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = parse(value);
  return Number.isNaN(d.getTime()) ? value : dateFmt.format(d);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const d = parse(value);
  return Number.isNaN(d.getTime()) ? value : dateTimeFmt.format(d);
}

/** "2026-09" → "Sep 2026". */
export function formatMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return monthFmt.format(new Date(y, (m ?? 1) - 1, 1));
}

/** Days between a date and now, whole days. */
export function daysSince(value: string | null | undefined): number | null {
  if (!value) return null;
  const t = parse(value).getTime();
  return Number.isNaN(t) ? null : Math.max(0, Math.floor((Date.now() - t) / 86_400_000));
}

/** "in-office" → "In office", "draft" → "Draft". */
export function sentenceCase(value: string | null | undefined): string {
  if (!value) return '—';
  const s = value.replace(/[-_]+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

export function errorMessage(err: unknown, fallback = 'Something went wrong. Try again.'): string {
  return err instanceof Error && err.message ? err.message : fallback;
}
