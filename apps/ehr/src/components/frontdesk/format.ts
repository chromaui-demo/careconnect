import type { Appointment, Patient } from '@careconnect/api-client';

/** Local calendar date as YYYY-MM-DD. */
export function localDateKey(date: Date = new Date()): string {
  return date.toLocaleDateString('en-CA');
}

export function parseTime(iso?: string | null): Date | null {
  if (!iso) return null;
  // Older rows came from SQLite's datetime('now'): "2026-10-17 17:22:01", UTC without a zone.
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(iso) ? `${iso.replace(' ', 'T')}Z` : iso;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatClock(iso?: string | null): string {
  const date = parseTime(iso);
  return date ? date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '';
}

export function formatDay(iso?: string | null, options: Intl.DateTimeFormatOptions = {}): string {
  const date = parseTime(iso);
  return date ? date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', ...options }) : '';
}

/** "Fri, Dec 18 · 9:00 AM" */
export function formatDayTime(iso?: string | null): string {
  const date = parseTime(iso);
  return date ? `${formatDay(iso)} · ${formatClock(iso)}` : '';
}

/** Dates of birth are calendar dates; format them without a time zone shift. */
export function formatDob(dob?: string): string {
  if (!dob) return '';
  const [y, m, d] = dob.split('-').map(Number);
  if (!y || !m || !d) return dob;
  return `${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}/${y}`;
}

export function ageFromDob(dob?: string, now: Date = new Date()): number | null {
  if (!dob) return null;
  const [y, m, d] = dob.split('-').map(Number);
  if (!y || !m || !d) return null;
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1;
  return age;
}

/** "03/14/1980 (46 y)" */
export function dobWithAge(dob?: string, now?: Date): string {
  const age = ageFromDob(dob, now);
  return age == null ? formatDob(dob) : `${formatDob(dob)} (${age} y)`;
}

const SEX_LABELS: Record<string, string> = { female: 'Female', male: 'Male', other: 'Other', unknown: 'Not recorded' };
export function sexLabel(value?: string): string {
  return SEX_LABELS[value ?? 'unknown'] ?? value ?? 'Not recorded';
}

export function fullName(p?: Pick<Patient, 'firstName' | 'lastName'> | null): string {
  return p ? `${p.firstName} ${p.lastName}`.trim() : '';
}

export function modeLabel(mode?: string): string {
  return mode === 'virtual' ? 'Video visit' : 'In person';
}

export function locationLabel(appt: Pick<Appointment, 'location' | 'serviceMode'>): string {
  if (appt.serviceMode === 'virtual') return 'Video';
  return !appt.location || appt.location === 'Unknown' ? 'Location to be confirmed' : appt.location;
}

export function providerLabel(provider?: string): string {
  return !provider || provider === 'Unassigned' ? 'No provider assigned' : provider;
}

export const STATUS_LABELS: Record<string, string> = {
  prebooked: 'Prebooked',
  'in-office': 'In office',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export function minutesSince(iso?: string | null, now: number = Date.now()): number | null {
  const date = parseTime(iso);
  if (!date) return null;
  return Math.max(0, Math.floor((now - date.getTime()) / 60000));
}

export type WaitLevel = 'ok' | 'watch' | 'long';
/** Under 10 minutes is on track, 10–24 worth watching, 25 or more a long wait. */
export function waitLevel(minutes: number): WaitLevel {
  if (minutes >= 25) return 'long';
  if (minutes >= 10) return 'watch';
  return 'ok';
}

export const WAIT_LEVEL_LABEL: Record<WaitLevel, string> = { ok: 'On track', watch: 'Waiting', long: 'Long wait' };

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h >= 24) return `${Math.floor(h / 24)} d ${h % 24} h`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

const digits = (value?: string) => (value ?? '').replace(/\D/g, '');

/** Tracking board search: name (either order), MRN, phone (digits only) or date of birth (ISO or MM/DD/YYYY). */
export function appointmentMatchesSearch(appt: Appointment, raw: string): boolean {
  const query = raw.trim().toLowerCase();
  if (!query) return true;
  const p = appt.patient;
  if (!p) return false;
  const first = p.firstName.toLowerCase();
  const last = p.lastName.toLowerCase();
  if (`${first} ${last}`.includes(query) || `${last} ${first}`.includes(query) || `${last}, ${first}`.includes(query))
    return true;
  if ((p.mrn ?? '').toLowerCase().includes(query)) return true;
  if (p.dateOfBirth === query || formatDob(p.dateOfBirth) === query) return true;
  const us = query.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (us && p.dateOfBirth === `${us[3]}-${us[1].padStart(2, '0')}-${us[2].padStart(2, '0')}`) return true;
  const queryDigits = digits(query);
  const onlyDigits = queryDigits.length === query.replace(/[\s()+.-]/g, '').length;
  if (onlyDigits && queryDigits.length >= 3) {
    if (digits(p.phone).includes(queryDigits)) return true;
    if (digits(p.mrn).includes(queryDigits)) return true;
  }
  return false;
}
