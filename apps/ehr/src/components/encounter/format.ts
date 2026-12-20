/** Display helpers for the encounter workspace. */

const SENTENCE_OVERRIDES: Record<string, string> = {
  'in-progress': 'In progress',
  'in-office': 'In office',
  signed: 'Signed',
  completed: 'Completed',
  prebooked: 'Pre-booked',
  cancelled: 'Cancelled',
  ordered: 'Ordered',
  pending: 'Pending',
  resulted: 'Resulted',
  sent: 'Sent',
  failed: 'Failed',
};

/** Turns API status strings such as "in-progress" into sentence case for display. */
export function statusLabel(status?: string | null): string {
  if (!status) return '';
  const key = status.toLowerCase();
  if (SENTENCE_OVERRIDES[key]) return SENTENCE_OVERRIDES[key];
  const words = key.replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Sex as recorded, or null when unknown so callers can omit it rather than print "unknown". */
export function sexLabel(gender?: string | null): string | null {
  if (!gender) return null;
  const g = gender.trim().toLowerCase();
  if (!g || g === 'unknown') return null;
  return g.charAt(0).toUpperCase() + g.slice(1);
}

export function ageInYears(dateOfBirth?: string | null, now = new Date()): number | null {
  if (!dateOfBirth) return null;
  const dob = new Date(`${dateOfBirth.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return null;
  let age = now.getFullYear() - dob.getFullYear();
  const beforeBirthday =
    now.getMonth() < dob.getMonth() || (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

/** Formats a date-only value (YYYY-MM-DD) without shifting it across time zones. */
export function formatDateOnly(value?: string | null): string {
  if (!value) return '';
  const d = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
}

/** Parses API timestamps, treating SQLite's "YYYY-MM-DD HH:MM:SS" as UTC. */
export function parseTimestamp(value?: string | null): Date | null {
  if (!value) return null;
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(value) ? `${value.replace(' ', 'T')}Z` : value;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatTime(value?: string | Date | null): string {
  const d = value instanceof Date ? value : parseTimestamp(value);
  if (!d) return '';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

/** "Today 10:42 AM", or "Dec 12, 2026, 10:42 AM" for other days. */
export function formatDateTime(value?: string | Date | null, now = new Date()): string {
  const d = value instanceof Date ? value : parseTimestamp(value);
  if (!d) return '';
  if (d.toDateString() === now.toDateString()) return `today ${formatTime(d)}`;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * The patient's medical record number as the record provides it. The patient
 * API has no MRN field yet, so this falls back to the same id-derived number
 * the patient list and patient chart show, keeping all three consistent.
 */
export function patientMrn(patient: { id: string; mrn?: string | null }): string {
  return patient.mrn?.trim() || patient.id.slice(0, 8).toUpperCase();
}
