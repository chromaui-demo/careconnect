import { Router, type Response } from 'express';
import { z } from 'zod';
import {
  ALLERGY_SEVERITIES,
  VITAL_DEFINITIONS,
  missingSignRequirements,
  validateVitals,
  type AllergyEntry,
  type AllergySeverity,
  type AllergyStatus,
  type EncounterVitalValues,
  type EncounterVitals,
  type VitalKey,
} from '@careconnect/types';
import { v4 as uuid } from 'uuid';
import { execute, queryAll, queryOne } from '../db/helpers.js';
import { authRequired } from '../middleware/auth.js';

export const encountersRouter = Router();
encountersRouter.use(authRequired);

const longText = z.string().max(20000);
const allergyEntrySchema = z.object({
  substance: z.string().trim().min(1).max(200),
  reaction: z.string().trim().max(500).optional(),
  severity: z.enum(ALLERGY_SEVERITIES as unknown as [AllergySeverity, ...AllergySeverity[]]).optional(),
});
const chartDataSchema = z.object({
  chiefComplaint: z.string().max(2048).optional(),
  hpi: longText.optional(),
  assessment: longText.optional(),
  plan: longText.optional(),
  medications: z.array(z.string().trim().min(1).max(500)).max(200).optional(),
  /** Legacy flat allergy list. Prefer allergyEntries. */
  allergies: z.array(z.string().trim().min(1).max(200)).max(100).optional(),
  allergyEntries: z.array(allergyEntrySchema).max(100).optional(),
  nkda: z.boolean().optional(),
});
const vitalsSchema = z.object(
  Object.fromEntries(VITAL_DEFINITIONS.map((d) => [d.key, z.number().nullable().optional()])) as Record<
    VitalKey,
    z.ZodOptional<z.ZodNullable<z.ZodNumber>>
  >,
);

encountersRouter.get('/by-appointment/:appointmentId', (req, res) => {
  const row = queryOne(`${ENCOUNTER_SELECT} WHERE e.appointment_id = ?`, String(req.params.appointmentId));
  if (!row) {
    res.status(404).json({ error: 'No encounter has been started for this visit.' });
    return;
  }
  res.json(mapEncounter(row));
});

encountersRouter.put('/:id/chart-data', (req, res) => {
  const id = String(req.params.id);
  const row = editableEncounter(id, res);
  if (!row) return;
  const parsed = chartDataSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues.map((i) => i.message).join(', ') });
    return;
  }
  const body = parsed.data;
  const sets: string[] = [];
  const params: Array<string | null> = [];
  const set = (column: string, value: string | null) => {
    sets.push(`${column} = ?`);
    params.push(value);
  };
  if (body.chiefComplaint !== undefined) set('chief_complaint', body.chiefComplaint);
  if (body.hpi !== undefined) set('hpi', body.hpi);
  if (body.assessment !== undefined) set('assessment', body.assessment);
  if (body.plan !== undefined) set('plan', body.plan);
  if (body.medications !== undefined) set('medications_json', JSON.stringify(body.medications));
  if (body.allergyEntries !== undefined || body.nkda !== undefined || body.allergies !== undefined) {
    const current = parseAllergies(row.allergies_json);
    const entries: AllergyEntry[] =
      body.allergyEntries ?? (body.allergies ? body.allergies.map((substance) => ({ substance })) : current.entries);
    const nkda = entries.length > 0 ? false : (body.nkda ?? current.nkda);
    set('allergies_json', JSON.stringify({ nkda, entries }));
  }
  if (sets.length > 0) execute(`UPDATE encounters SET ${sets.join(', ')} WHERE id = ?`, ...params, id);
  res.json(mapEncounter(loadEncounterRow(id)!));
});

encountersRouter.put('/:id/vitals', (req, res) => {
  const id = String(req.params.id);
  if (!editableEncounter(id, res)) return;
  const parsed = vitalsSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Vitals must be numbers.' });
    return;
  }
  const values: EncounterVitalValues = {};
  for (const d of VITAL_DEFINITIONS) {
    const v = parsed.data[d.key];
    if (v != null) values[d.key] = v;
  }
  if (Object.keys(values).length === 0) {
    res.status(400).json({ error: 'Enter at least one vital sign.' });
    return;
  }
  const errors = validateVitals(values);
  if (Object.keys(errors).length > 0) {
    res.status(422).json({ error: Object.values(errors).join(' '), fields: errors });
    return;
  }
  const recorded: EncounterVitals = {
    ...values,
    recordedAt: new Date().toISOString(),
    recordedByName: `${req.user!.firstName} ${req.user!.lastName}`.trim(),
  };
  execute('UPDATE encounters SET vitals_json = ? WHERE id = ?', JSON.stringify(recorded), id);
  res.json(mapEncounter(loadEncounterRow(id)!));
});

encountersRouter.post('/:id/sign', (req, res) => {
  const id = String(req.params.id);
  const row = editableEncounter(id, res);
  if (!row) return;
  const missing = missingSignRequirements({
    chiefComplaint: row.chief_complaint as string | null,
    hpi: row.hpi as string | null,
    assessment: row.assessment as string | null,
    plan: row.plan as string | null,
    allergyStatus: parseAllergies(row.allergies_json).status,
  });
  if (missing.length > 0) {
    res.status(422).json({ error: missing.map((m) => m.message).join(' '), missing });
    return;
  }
  execute(
    `UPDATE encounters SET status = 'signed', signed_at = ?, signed_by = ? WHERE id = ? AND status != 'signed'`,
    new Date().toISOString(),
    req.user!.id,
    id,
  );
  execute(
    `UPDATE appointments SET status = 'completed' WHERE id = (SELECT appointment_id FROM encounters WHERE id = ?)`,
    id,
  );
  execute(
    'INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, details_json) VALUES (?, ?, ?, ?, ?, ?)',
    uuid(),
    req.user!.id,
    'encounter.signed',
    'encounter',
    id,
    JSON.stringify({ appointmentId: row.appointment_id, patientId: row.patient_id }),
  );
  res.json(mapEncounter(loadEncounterRow(id)!));
});

const ENCOUNTER_SELECT = `SELECT e.*, u.first_name || ' ' || u.last_name AS signed_by_name
  FROM encounters e LEFT JOIN users u ON u.id = e.signed_by`;

export function loadEncounterRow(id: string) {
  return queryOne(`${ENCOUNTER_SELECT} WHERE e.id = ?`, id);
}

/**
 * Loads an encounter for a write. Sends 404 for an unknown encounter and 409
 * for a signed one (signed notes are locked), and returns undefined then.
 */
export function editableEncounter(id: string, res: Response) {
  const row = loadEncounterRow(id);
  if (!row) {
    res.status(404).json({ error: 'Encounter not found.' });
    return undefined;
  }
  if (row.status === 'signed') {
    res.status(409).json({ error: 'This note is signed and can no longer be changed.' });
    return undefined;
  }
  return row;
}

/** Reads allergies_json, which holds either a legacy string list or `{ nkda, entries }`. */
export function parseAllergies(raw: unknown): { entries: AllergyEntry[]; nkda: boolean; status: AllergyStatus } {
  let entries: AllergyEntry[] = [];
  let nkda = false;
  if (raw != null && raw !== '') {
    try {
      const value = JSON.parse(String(raw)) as unknown;
      const list = Array.isArray(value) ? value : (value as { entries?: unknown[] })?.entries;
      nkda = !Array.isArray(value) && Boolean((value as { nkda?: boolean })?.nkda);
      entries = (list ?? [])
        .map((item) => (typeof item === 'string' ? { substance: item } : (item as AllergyEntry)))
        .filter((item) => item && typeof item.substance === 'string' && item.substance.trim() !== '');
    } catch {
      entries = [];
    }
  }
  const status: AllergyStatus = entries.length > 0 ? 'recorded' : nkda ? 'nkda' : 'unrecorded';
  return { entries, nkda: entries.length === 0 && nkda, status };
}

function mapEncounter(row: Record<string, unknown>) {
  const allergies = parseAllergies(row.allergies_json);
  return {
    id: row.id,
    appointmentId: row.appointment_id,
    patientId: row.patient_id,
    status: row.status,
    chiefComplaint: row.chief_complaint,
    vitals: row.vitals_json ? JSON.parse(String(row.vitals_json)) : undefined,
    allergies: allergies.entries.map((a) => a.substance),
    allergyEntries: allergies.entries,
    allergyStatus: allergies.status,
    nkda: allergies.nkda,
    medications: row.medications_json ? JSON.parse(String(row.medications_json)) : [],
    hpi: row.hpi,
    assessment: row.assessment,
    plan: row.plan,
    signedAt: row.signed_at ?? undefined,
    signedBy: row.signed_by ?? undefined,
    signedByName: row.signed_by_name ?? undefined,
  };
}

export const tasksRouter = Router();
tasksRouter.use(authRequired);

tasksRouter.get('/', (req, res) => {
  const status = req.query.status as string | undefined;
  let rows =
    queryAll(`SELECT t.*, u.first_name || ' ' || u.last_name as assignee_name, p.first_name || ' ' || p.last_name as patient_name
    FROM tasks t LEFT JOIN users u ON u.id = t.assignee_id LEFT JOIN patients p ON p.id = t.patient_id ORDER BY t.created_at DESC`);
  if (status) rows = rows.filter((r) => r.status === status);
  res.json(
    rows.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      status: t.status,
      priority: t.priority,
      assigneeId: t.assignee_id,
      assigneeName: t.assignee_name,
      patientId: t.patient_id,
      patientName: t.patient_name,
      dueDate: t.due_date,
      createdAt: t.created_at,
    })),
  );
});

tasksRouter.post('/', (req, res) => {
  const { title, description, priority, assigneeId, patientId, dueDate } = req.body;
  const id = uuid();
  execute(
    'INSERT INTO tasks (id, title, description, priority, assignee_id, patient_id, due_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
    id,
    title,
    description ?? '',
    priority ?? 'normal',
    assigneeId ?? null,
    patientId ?? null,
    dueDate ?? null,
  );
  res.status(201).json({ id });
});

tasksRouter.patch('/:id', (req, res) => {
  const { status, assigneeId, priority } = req.body;
  execute(
    'UPDATE tasks SET status = COALESCE(?, status), assignee_id = COALESCE(?, assignee_id), priority = COALESCE(?, priority) WHERE id = ?',
    status,
    assigneeId,
    priority,
    String(req.params.id),
  );
  res.json({ ok: true });
});

export const reportsRouter = Router();
reportsRouter.use(authRequired);

reportsRouter.get('/incomplete-encounters', (_req, res) => {
  const rows = queryAll(
    "SELECT e.*, p.first_name, p.last_name FROM encounters e JOIN patients p ON p.id = e.patient_id WHERE e.status = 'in-progress'",
  );
  res.json(
    rows.map((r) => ({
      id: r.id,
      patientName: `${r.first_name} ${r.last_name}`,
      status: r.status,
      chiefComplaint: r.chief_complaint,
    })),
  );
});

reportsRouter.get('/recent-patients', (_req, res) => {
  res.json(
    queryAll('SELECT id, first_name, last_name, created_at FROM patients ORDER BY created_at DESC LIMIT 20').map(
      (p) => ({
        id: p.id,
        name: `${p.first_name} ${p.last_name}`,
        createdAt: p.created_at,
      }),
    ),
  );
});

reportsRouter.get('/daily-payments', (_req, res) => {
  res.json(
    queryAll(
      "SELECT id, payer_name, total_amount, submitted_at FROM claims WHERE status = 'submitted' ORDER BY submitted_at DESC LIMIT 30",
    ).map((c) => ({
      claimId: c.id,
      payer: c.payer_name,
      amount: c.total_amount,
      date: c.submitted_at,
    })),
  );
});

reportsRouter.get('/kpis', (_req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  res.json({
    totalAppointments: queryAll('SELECT id FROM appointments').length,
    inOffice: queryAll("SELECT id FROM appointments WHERE status = 'in-office'").length,
    completedToday: queryAll("SELECT id FROM appointments WHERE status = 'completed'").length,
    appointmentsToday: queryAll('SELECT id FROM appointments WHERE scheduled_time LIKE ?', `${today}%`).length,
    openTasks: queryAll("SELECT id FROM tasks WHERE status = 'open'").length,
  });
});
