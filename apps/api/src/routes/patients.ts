import { z } from 'zod';
import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { execute, queryAll, queryOne } from '../db/helpers.js';
import { authRequired } from '../middleware/auth.js';
import { nextPatientMrn } from '../services/mrn.js';

export const patientsRouter = Router();
patientsRouter.use(authRequired);

const digits = (value: unknown) => String(value ?? '').replace(/\D/g, '');

/** Accepts ISO dates and US-style dates (12/31/1980 or 12-31-1980); returns YYYY-MM-DD or null. */
function parseDateQuery(value: string): string | null {
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return value;
  const us = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (us) return `${us[3]}-${us[1].padStart(2, '0')}-${us[2].padStart(2, '0')}`;
  return null;
}

/**
 * Front-desk search: name, MRN, phone (digits only, so "(555) 100" and "555100"
 * both match), date of birth, or email.
 */
export function patientMatchesSearch(row: Record<string, unknown>, rawSearch: string): boolean {
  const search = rawSearch.trim().toLowerCase();
  if (!search) return true;
  const name = `${row.first_name} ${row.last_name}`.toLowerCase();
  const reversed = `${row.last_name}, ${row.first_name}`.toLowerCase();
  if (
    name.includes(search) ||
    reversed.includes(search) ||
    `${row.last_name} ${row.first_name}`.toLowerCase().includes(search)
  )
    return true;
  if (
    String(row.email ?? '')
      .toLowerCase()
      .includes(search)
  )
    return true;
  if (
    String(row.mrn ?? '').toLowerCase() === search ||
    String(row.mrn ?? '')
      .toLowerCase()
      .includes(search)
  )
    return true;
  const date = parseDateQuery(search);
  if (date && row.date_of_birth === date) return true;
  const searchDigits = digits(search);
  // Four digits or more, so a short number doesn't match half the clinic.
  if (!date && searchDigits.length >= 4 && searchDigits.length === search.replace(/[\s()+.-]/g, '').length) {
    if (digits(row.phone).includes(searchDigits)) return true;
    if (digits(row.mrn).includes(searchDigits)) return true;
  }
  return false;
}

patientsRouter.get('/', (req, res) => {
  const search = z.string().max(256).optional().parse(req.query.search);
  let rows = queryAll('SELECT * FROM patients ORDER BY last_name, first_name');
  if (search) rows = rows.filter((p) => patientMatchesSearch(p, search));
  res.json(rows.map(mapPatient));
});

/**
 * Possible existing charts for a new registration: same date of birth and a
 * matching first or last name, or the same phone number. The front desk sees
 * these before a duplicate chart is created.
 */
patientsRouter.get('/matches', (req, res) => {
  const { firstName, lastName, dateOfBirth, phone } = z
    .object({
      firstName: z.string().trim().max(80).optional(),
      lastName: z.string().trim().max(80).optional(),
      dateOfBirth: z.string().trim().max(20).optional(),
      phone: z.string().trim().max(40).optional(),
    })
    .parse(req.query);
  const first = firstName?.toLowerCase() ?? '';
  const last = lastName?.toLowerCase() ?? '';
  const phoneDigits = digits(phone);
  const rows = queryAll('SELECT * FROM patients ORDER BY last_name, first_name').filter((p) => {
    const sameDob = !!dateOfBirth && p.date_of_birth === dateOfBirth;
    const sameFirst = !!first && String(p.first_name).toLowerCase() === first;
    const sameLast = !!last && String(p.last_name).toLowerCase() === last;
    const samePhone = phoneDigits.length >= 7 && digits(p.phone).endsWith(phoneDigits.slice(-10));
    return (sameDob && (sameFirst || sameLast)) || (sameFirst && sameLast && !dateOfBirth) || samePhone;
  });
  res.json(rows.slice(0, 10).map(mapPatient));
});

patientsRouter.get('/:id/summary', (req, res) => {
  const id = String(req.params.id);
  if (!queryOne('SELECT id FROM patients WHERE id = ?', id)) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  res.json(patientSummary(id));
});

patientsRouter.get('/:id', (req, res) => {
  const row = queryOne('SELECT * FROM patients WHERE id = ?', String(req.params.id));
  if (!row) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  res.json(mapPatient(row));
});

export const newPatientFields = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  dateOfBirth: z.iso.date(),
  gender: z.enum(['female', 'male', 'other', 'unknown']).optional(),
  phone: z.string().max(40).optional(),
  email: z.union([z.email(), z.literal('')]).optional(),
  address: z.union([z.string(), z.record(z.string(), z.string())]).optional(),
});

/** Inserts a patient with the next MRN; returns the new id. */
export function insertPatient(fields: z.infer<typeof newPatientFields>): string {
  const id = uuid();
  execute(
    `INSERT INTO patients (id, mrn, first_name, last_name, date_of_birth, gender, phone, email, address_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    nextPatientMrn(),
    fields.firstName,
    fields.lastName,
    fields.dateOfBirth,
    fields.gender ?? 'unknown',
    fields.phone || null,
    fields.email || null,
    fields.address ? JSON.stringify(fields.address) : null,
  );
  return id;
}

patientsRouter.post('/', (req, res) => {
  const id = insertPatient(newPatientFields.parse(req.body));
  const row = queryOne('SELECT mrn FROM patients WHERE id = ?', id);
  res.status(201).json({ id, mrn: row?.mrn });
});

function splitList(value: unknown): string[] {
  if (typeof value !== 'string') return [];
  return value
    .split(/\n|;|,/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseJsonList(value: unknown): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(String(value));
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function uniqueCaseInsensitive(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((v) => {
    const key = v.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function toIso(value: unknown): string | undefined {
  if (value == null || value === '') return undefined;
  const s = String(value);
  return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s) ? `${s.replace(' ', 'T')}Z` : s;
}

/** Chart overview: what staff need before they talk to the patient, assembled from existing records. */
function patientSummary(patientId: string) {
  const encounters = queryAll(
    `SELECT e.* FROM encounters e LEFT JOIN appointments a ON a.id = e.appointment_id
     WHERE e.patient_id = ? ORDER BY COALESCE(e.signed_at, a.scheduled_time) DESC`,
    patientId,
  );
  const allergies = uniqueCaseInsensitive(encounters.flatMap((e) => parseJsonList(e.allergies_json)));
  const problems = uniqueCaseInsensitive(
    encounters.flatMap((e) => {
      if (!e.extended_chart_json) return [];
      try {
        return splitList(JSON.parse(String(e.extended_chart_json)).conditions);
      } catch {
        return [];
      }
    }),
  );
  const erx = queryAll(
    `SELECT x.medication, x.dosage, x.status FROM erx_orders x JOIN encounters e ON e.id = x.encounter_id
     WHERE e.patient_id = ? ORDER BY x.ordered_at DESC`,
    patientId,
  );
  const medications: Array<{ name: string; dosage?: string; status?: string }> = [];
  const seenMeds = new Set<string>();
  for (const row of erx) {
    const key = String(row.medication).toLowerCase();
    if (seenMeds.has(key)) continue;
    seenMeds.add(key);
    medications.push({
      name: String(row.medication),
      dosage: row.dosage ? String(row.dosage) : undefined,
      status: String(row.status),
    });
  }
  for (const name of encounters.flatMap((e) => parseJsonList(e.medications_json))) {
    const key = name.toLowerCase();
    // "Sertraline 50mg daily" from a note is the same drug as the "Sertraline" eRx order.
    if (seenMeds.has(key) || [...seenMeds].some((known) => key.startsWith(`${known} `))) continue;
    seenMeds.add(key);
    medications.push({ name });
  }
  const hasCoverageTable = !!queryOne(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'patient_coverages'",
  );
  const coverages = hasCoverageTable
    ? queryAll('SELECT * FROM patient_coverages WHERE patient_id = ? AND active = 1 ORDER BY rank', patientId).map(
        (c) => ({
          payerName: String(c.payer_name),
          memberId: c.member_id ? String(c.member_id) : undefined,
          rank: Number(c.rank ?? 1),
        }),
      )
    : [];
  const nowIso = new Date().toISOString();
  const upcoming = queryAll(
    "SELECT * FROM appointments WHERE patient_id = ? AND status = 'prebooked' ORDER BY scheduled_time",
    patientId,
  ).find((a) => (toIso(a.scheduled_time) ?? '') >= nowIso);
  const provider = upcoming?.provider_id
    ? queryOne('SELECT first_name, last_name FROM users WHERE id = ?', String(upcoming.provider_id))
    : undefined;
  const location = upcoming?.location_id
    ? queryOne('SELECT name FROM locations WHERE id = ?', String(upcoming.location_id))
    : undefined;
  return {
    allergies,
    problems,
    medications,
    coverages,
    upcomingVisit: upcoming
      ? {
          id: String(upcoming.id),
          scheduledTime: toIso(upcoming.scheduled_time)!,
          reasonForVisit: String(upcoming.reason_for_visit),
          serviceMode: String(upcoming.service_mode),
          provider: provider ? `Dr. ${provider.first_name} ${provider.last_name}` : undefined,
          location: location ? String(location.name) : undefined,
        }
      : null,
  };
}

function mapPatient(row: Record<string, unknown>) {
  return {
    id: row.id,
    mrn: row.mrn ?? undefined,
    firstName: row.first_name,
    lastName: row.last_name,
    dateOfBirth: row.date_of_birth,
    gender: row.gender,
    phone: row.phone,
    email: row.email,
    address: row.address_json ? JSON.parse(String(row.address_json)) : undefined,
    createdAt: row.created_at,
  };
}
