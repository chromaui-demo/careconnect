import { z } from 'zod';
import { booking, schedule, statusChange } from '../validation.js';
import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { execute, queryAll, queryOne } from '../db/helpers.js';
import { authRequired } from '../middleware/auth.js';
import { assignPaperworkToAppointment } from '../services/paperwork.js';
import { assertAppointmentAccess, getLinkedPatientId, isStaffRole } from '../services/patient-access.js';
import { nextPatientMrn } from '../services/mrn.js';
import { insertPatient } from './patients.js';

export const appointmentsRouter = Router();

/** SQLite's datetime('now') has no zone; older rows store it. Return every time as ISO 8601 UTC. */
function toIso(value: unknown): string | undefined {
  if (value == null || value === '') return undefined;
  const s = String(value);
  return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s) ? `${s.replace(' ', 'T')}Z` : s;
}

function mapAppointment(row: Record<string, unknown>) {
  const patient = queryOne('SELECT * FROM patients WHERE id = ?', String(row.patient_id));
  const location = row.location_id
    ? queryOne('SELECT name FROM locations WHERE id = ?', String(row.location_id))
    : undefined;
  const provider = row.provider_id
    ? queryOne('SELECT first_name, last_name FROM users WHERE id = ?', String(row.provider_id))
    : undefined;

  return {
    id: row.id,
    patientId: row.patient_id,
    patient: patient
      ? {
          id: patient.id,
          mrn: patient.mrn ?? undefined,
          firstName: patient.first_name,
          lastName: patient.last_name,
          dateOfBirth: patient.date_of_birth,
          gender: patient.gender,
          phone: patient.phone,
          email: patient.email,
          address: patient.address_json ? JSON.parse(String(patient.address_json)) : undefined,
        }
      : undefined,
    status: row.status,
    serviceMode: row.service_mode,
    reasonForVisit: row.reason_for_visit,
    scheduledTime: toIso(row.scheduled_time),
    checkInTime: toIso(row.check_in_time),
    location: location?.name ?? 'Unknown',
    locationId: row.location_id,
    provider: provider ? `Dr. ${provider.first_name} ${provider.last_name}` : 'Unassigned',
    providerId: row.provider_id,
    visitType: row.visit_type,
    createdAt: toIso(row.created_at),
  };
}

const walkInBody = z.object({
  patientId: z.string().trim().min(1).max(128).optional(),
  firstName: z.string().trim().max(80).optional(),
  lastName: z.string().trim().max(80).optional(),
  dateOfBirth: z.iso.date().optional(),
  gender: z.enum(['female', 'male', 'other', 'unknown']).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.union([z.email(), z.literal('')]).optional(),
  reasonForVisit: z.string().trim().max(2048).optional(),
  serviceMode: z.enum(['in-person', 'virtual']).default('in-person'),
  locationId: z.string().trim().min(1).max(128).optional(),
  providerId: z.string().trim().min(1).max(128).optional(),
  scheduledTime: z.string().optional(),
});

/**
 * Walk-in: staff pick an existing chart (patientId) or register a new patient
 * with a real date of birth; a portal patient always uses their own chart.
 * Location and provider are honored when given; otherwise the first location
 * and provider are used, as the portal's walk-in has always done.
 */
appointmentsRouter.post('/walk-in', authRequired, (req, res) => {
  const body = walkInBody.parse(req.body);
  const linkedPatientId = req.user ? getLinkedPatientId(req.user) : null;
  let pid: string;
  if (linkedPatientId) {
    pid = linkedPatientId;
  } else if (body.patientId) {
    if (!queryOne('SELECT id FROM patients WHERE id = ?', body.patientId)) {
      res.status(404).json({ error: 'Patient not found' });
      return;
    }
    pid = body.patientId;
  } else {
    if (!body.firstName || !body.lastName || !body.dateOfBirth) {
      res.status(400).json({ error: 'First name, last name and date of birth are required for a new patient.' });
      return;
    }
    pid = insertPatient({
      firstName: body.firstName,
      lastName: body.lastName,
      dateOfBirth: body.dateOfBirth,
      gender: body.gender,
      phone: body.phone,
      email: body.email,
    });
  }
  const loc = body.locationId
    ? queryOne('SELECT id FROM locations WHERE id = ?', body.locationId)
    : // Without an explicit location, walk-ins go to the main clinic, as the portal tells patients.
      (queryOne("SELECT id FROM locations WHERE name = 'Main Clinic'") ?? queryOne('SELECT id FROM locations LIMIT 1'));
  if (body.locationId && !loc) {
    res.status(400).json({ error: 'Unknown location' });
    return;
  }
  const provider = body.providerId
    ? queryOne("SELECT id FROM users WHERE id = ? AND role = 'Provider'", body.providerId)
    : queryOne("SELECT id FROM users WHERE role = 'Provider' LIMIT 1");
  if (body.providerId && !provider) {
    res.status(400).json({ error: 'Unknown provider' });
    return;
  }
  const apptId = uuid();
  const encId = uuid();
  const now = new Date().toISOString();
  const reason = body.reasonForVisit || 'Walk-in visit';
  execute(
    `INSERT INTO appointments (id, patient_id, status, service_mode, reason_for_visit, scheduled_time, check_in_time, location_id, provider_id, visit_type)
    VALUES (?, ?, 'in-office', ?, ?, ?, ?, ?, ?, 'Walk-in')`,
    apptId,
    pid,
    body.serviceMode,
    reason,
    now,
    now,
    loc?.id != null ? String(loc.id) : null,
    provider?.id != null ? String(provider.id) : null,
  );
  execute(
    `INSERT INTO encounters (id, appointment_id, patient_id, status, chief_complaint) VALUES (?, ?, ?, 'in-progress', ?)`,
    encId,
    apptId,
    pid,
    reason,
  );
  assignPaperworkToAppointment(apptId);
  const row = queryOne('SELECT * FROM appointments WHERE id = ?', apptId)!;
  res.status(201).json(mapAppointment(row));
});

appointmentsRouter.get('/slots/available', authRequired, (_req, res) => {
  const providers = queryAll("SELECT id, first_name, last_name FROM users WHERE role = 'Provider'");
  const loc = queryOne('SELECT id, name FROM locations LIMIT 1');
  const slots = [];
  for (let i = 1; i <= 8; i++) {
    const start = new Date();
    start.setDate(start.getDate() + 1);
    start.setHours(8 + i, 0, 0, 0);
    const end = new Date(start);
    end.setMinutes(30);
    const p = providers[i % providers.length];
    slots.push({
      id: `slot-${i}`,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      available: i !== 3 && i !== 6,
      provider: `Dr. ${p.first_name} ${p.last_name}`,
      providerId: p.id,
      location: loc?.name,
      locationId: loc?.id,
    });
  }
  res.json(slots);
});

appointmentsRouter.get('/', authRequired, (req, res) => {
  const { status, location, provider } = req.query;
  let rows = queryAll('SELECT * FROM appointments ORDER BY scheduled_time');
  if (req.user && !isStaffRole(req.user.role)) {
    const patientId = getLinkedPatientId(req.user);
    if (!patientId) {
      res.json([]);
      return;
    }
    rows = rows.filter((r) => String(r.patient_id) === patientId);
  }
  if (status) rows = rows.filter((r) => r.status === status);
  if (location && location !== 'all') {
    rows = rows.filter((r) => {
      const loc = queryOne('SELECT name FROM locations WHERE id = ?', String(r.location_id));
      return loc?.name === location;
    });
  }
  if (provider && provider !== 'all') {
    // The EHR sends the provider's id. A name, with or without "Dr.", is still
    // accepted from older clients; it never matched before, because they sent
    // "First Last" and this compared it with "Dr. First Last".
    const wanted = String(provider).replace(/^Dr\.\s*/, '');
    rows = rows.filter((r) => {
      if (String(r.provider_id) === wanted) return true;
      const p = queryOne('SELECT first_name, last_name FROM users WHERE id = ?', String(r.provider_id));
      return !!p && `${p.first_name} ${p.last_name}` === wanted;
    });
  }
  res.json(rows.map(mapAppointment));
});

appointmentsRouter.get('/:id', authRequired, (req, res) => {
  const id = String(req.params.id);
  if (!assertAppointmentAccess(req, res, id)) return;
  const row = queryOne('SELECT * FROM appointments WHERE id = ?', id);
  if (!row) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json(mapAppointment(row));
});

appointmentsRouter.post('/', authRequired, (req, res) => {
  const id = uuid();
  const {
    patientId,
    firstName,
    lastName,
    dateOfBirth,
    gender,
    phone,
    email,
    reasonForVisit,
    serviceMode,
    scheduledTime,
    locationId,
    providerId,
    visitType,
  } = booking.parse(req.body);

  let pid = patientId;
  const linkedPatientId = req.user ? getLinkedPatientId(req.user) : null;
  if (linkedPatientId) {
    pid = linkedPatientId;
  } else if (pid && !queryOne('SELECT id FROM patients WHERE id=?', pid)) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  } else if (!pid) {
    if (!firstName || !lastName || !dateOfBirth) {
      res.status(400).json({ error: 'Patient details required' });
      return;
    }
    pid = uuid();
    execute(
      `INSERT INTO patients (id, mrn, first_name, last_name, date_of_birth, gender, phone, email) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      pid,
      nextPatientMrn(),
      firstName,
      lastName,
      dateOfBirth,
      gender ?? 'unknown',
      phone ?? null,
      email ?? null,
    );
  }

  execute(
    `INSERT INTO appointments (id, patient_id, status, service_mode, reason_for_visit, scheduled_time, location_id, provider_id, visit_type) VALUES (?, ?, 'prebooked', ?, ?, ?, ?, ?, ?)`,
    id,
    pid,
    serviceMode ?? 'in-person',
    reasonForVisit,
    scheduledTime,
    locationId ?? null,
    providerId ?? null,
    visitType ?? 'New Patient',
  );

  assignPaperworkToAppointment(id);

  const row = queryOne('SELECT * FROM appointments WHERE id = ?', id)!;
  res.status(201).json(mapAppointment(row));
});

appointmentsRouter.patch('/:id/status', authRequired, (req, res) => {
  const id = String(req.params.id);
  if (!req.user || !isStaffRole(req.user.role)) {
    res.status(403).json({ error: 'Staff only' });
    return;
  }
  if (!assertAppointmentAccess(req, res, id)) return;
  const { status } = statusChange.parse(req.body);
  const checkInTime = status === 'in-office' ? new Date().toISOString() : null;
  execute(
    'UPDATE appointments SET status = ?, check_in_time = COALESCE(?, check_in_time) WHERE id = ?',
    status,
    checkInTime,
    id,
  );

  if (status === 'in-office') {
    const appt = queryOne('SELECT * FROM appointments WHERE id = ?', id);
    const existing = queryOne('SELECT id FROM encounters WHERE appointment_id = ?', id);
    if (!existing && appt) {
      execute(
        `INSERT INTO encounters (id, appointment_id, patient_id, status, chief_complaint) VALUES (?, ?, ?, 'in-progress', ?)`,
        uuid(),
        id,
        String(appt.patient_id),
        String(appt.reason_for_visit),
      );
    }
  }

  const row = queryOne('SELECT * FROM appointments WHERE id = ?', id)!;
  res.json(mapAppointment(row));
});

appointmentsRouter.post('/:id/check-in', authRequired, (req, res) => {
  const id = String(req.params.id);
  if (!assertAppointmentAccess(req, res, id)) return;
  execute(
    "UPDATE appointments SET status = 'in-office', check_in_time = ? WHERE id = ? AND status = 'prebooked'",
    new Date().toISOString(),
    id,
  );
  const appt = queryOne('SELECT * FROM appointments WHERE id = ?', id);
  if (!appt) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  if (appt.status !== 'in-office') {
    res.status(409).json({ error: 'Only booked visits can be checked in.' });
    return;
  }
  const existing = queryOne('SELECT id FROM encounters WHERE appointment_id = ?', id);
  if (!existing) {
    execute(
      `INSERT INTO encounters (id, appointment_id, patient_id, status, chief_complaint) VALUES (?, ?, ?, 'in-progress', ?)`,
      uuid(),
      id,
      String(appt.patient_id),
      String(appt.reason_for_visit),
    );
  }
  res.json(mapAppointment(appt));
});

appointmentsRouter.patch('/:id/cancel', authRequired, (req, res) => {
  const id = String(req.params.id);
  if (!assertAppointmentAccess(req, res, id)) return;
  const current = queryOne('SELECT status FROM appointments WHERE id = ?', id);
  if (current && current.status !== 'prebooked' && current.status !== 'cancelled') {
    res.status(409).json({ error: 'Only prebooked visits can be cancelled.' });
    return;
  }
  execute("UPDATE appointments SET status = 'cancelled' WHERE id = ?", id);
  const row = queryOne('SELECT * FROM appointments WHERE id = ?', id);
  if (!row) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json(mapAppointment(row));
});

appointmentsRouter.patch('/:id/reschedule', authRequired, (req, res) => {
  const id = String(req.params.id);
  if (!assertAppointmentAccess(req, res, id)) return;
  const { scheduledTime, providerId, locationId } = schedule.parse(req.body);
  const current = queryOne('SELECT status FROM appointments WHERE id = ?', id);
  if (current && current.status !== 'prebooked' && current.status !== 'cancelled') {
    res.status(409).json({ error: 'Only prebooked or cancelled visits can be rescheduled.' });
    return;
  }
  execute(
    "UPDATE appointments SET scheduled_time = COALESCE(?, scheduled_time), provider_id = COALESCE(?, provider_id), location_id = COALESCE(?, location_id), status = 'prebooked' WHERE id = ?",
    scheduledTime,
    providerId ?? null,
    locationId ?? null,
    id,
  );
  const row = queryOne('SELECT * FROM appointments WHERE id = ?', id);
  if (!row) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json(mapAppointment(row));
});

/**
 * Undo a check-in made by mistake: back to prebooked, arrival time cleared,
 * and the encounter the check-in opened removed while nothing is charted in it.
 */
appointmentsRouter.post('/:id/undo-check-in', authRequired, (req, res) => {
  const id = String(req.params.id);
  if (!req.user || !isStaffRole(req.user.role)) {
    res.status(403).json({ error: 'Staff only' });
    return;
  }
  if (!assertAppointmentAccess(req, res, id)) return;
  const appt = queryOne('SELECT * FROM appointments WHERE id = ?', id)!;
  if (appt.status !== 'in-office') {
    res.status(409).json({ error: 'This visit is no longer checked in.' });
    return;
  }
  const enc = queryOne('SELECT * FROM encounters WHERE appointment_id = ?', id);
  const charted =
    !!enc &&
    (enc.status !== 'in-progress' ||
      !!enc.vitals_json ||
      !!enc.hpi ||
      !!enc.assessment ||
      !!enc.plan ||
      !!enc.signed_at);
  if (charted) {
    res.status(409).json({ error: 'Charting has started for this visit, so the check-in can’t be undone.' });
    return;
  }
  if (enc && queryOne('SELECT id FROM erx_orders WHERE encounter_id = ? LIMIT 1', String(enc.id))) {
    res.status(409).json({ error: 'Orders exist for this visit, so the check-in can’t be undone.' });
    return;
  }
  if (enc) execute('DELETE FROM encounters WHERE id = ?', String(enc.id));
  execute("UPDATE appointments SET status = 'prebooked', check_in_time = NULL WHERE id = ?", id);
  res.json(mapAppointment(queryOne('SELECT * FROM appointments WHERE id = ?', id)!));
});
