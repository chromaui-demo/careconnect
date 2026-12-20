import { Router } from 'express';
import { z } from 'zod';
import { findAllergyConflicts, formatPrescriptionSig } from '@careconnect/types';
import { v4 as uuid } from 'uuid';
import { execute, queryAll, queryOne } from '../db/helpers.js';
import { authRequired } from '../middleware/auth.js';
import { editableEncounter, parseAllergies } from './encounters.js';
import { PHARMACIES } from '../db/demo-directory.js';
import { daysSupplyFor } from '../services/medication-supply.js';

export const labsRouter = Router();
labsRouter.use(authRequired);

labsRouter.get('/encounter/:encounterId', (req, res) => {
  const encounterId = String(req.params.encounterId);
  const orders = queryAll('SELECT * FROM lab_orders WHERE encounter_id = ? ORDER BY ordered_at DESC', encounterId);
  res.json(orders.map(mapOrder));
});

labsRouter.post('/encounter/:encounterId', (req, res) => {
  const encounterId = String(req.params.encounterId);
  const parsed = z.object({ testName: z.string().trim().min(1).max(200) }).safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Choose a test to order.' });
    return;
  }
  if (!editableEncounter(encounterId, res)) return;
  const id = uuid();
  execute(
    'INSERT INTO lab_orders (id, encounter_id, test_name) VALUES (?, ?, ?)',
    id,
    encounterId,
    parsed.data.testName,
  );
  res.status(201).json(mapOrder(queryOne('SELECT * FROM lab_orders WHERE id = ?', id)!));
});

labsRouter.post('/:orderId/result', (req, res) => {
  const orderId = String(req.params.orderId);
  const { resultValue, resultUnit, abnormal } = req.body;
  const resultId = uuid();
  execute(
    "INSERT INTO lab_results (id, lab_order_id, result_value, result_unit, abnormal, resulted_at) VALUES (?, ?, ?, ?, ?, datetime('now'))",
    resultId,
    orderId,
    resultValue,
    resultUnit ?? '',
    abnormal ? 1 : 0,
  );
  execute("UPDATE lab_orders SET status = 'resulted' WHERE id = ?", orderId);
  res.json({ id: resultId });
});

function mapOrder(row: Record<string, unknown>) {
  const results = queryAll('SELECT * FROM lab_results WHERE lab_order_id = ?', String(row.id));
  return {
    id: row.id,
    encounterId: row.encounter_id,
    testName: row.test_name,
    status: row.status,
    orderedAt: row.ordered_at,
    results: results.map((r) => ({
      id: r.id,
      value: r.result_value,
      unit: r.result_unit,
      abnormal: r.abnormal === 1,
      resultedAt: r.resulted_at,
    })),
  };
}

export const erxRouter = Router();
erxRouter.use(authRequired);

erxRouter.get('/encounter/:encounterId', (req, res) => {
  const rows = queryAll(
    'SELECT * FROM erx_orders WHERE encounter_id = ? ORDER BY ordered_at DESC',
    String(req.params.encounterId),
  );
  res.json(
    rows.map((r) => ({
      id: r.id,
      medication: r.medication,
      dosage: r.dosage,
      status: r.status,
      pharmacy: r.pharmacy,
      orderedAt: r.ordered_at,
    })),
  );
});

const shortText = z.string().trim().max(200);
const prescriptionSchema = z.object({
  medication: shortText.min(1, 'Choose a medication.'),
  dose: shortText.min(1, 'Enter a dose.'),
  route: shortText.min(1, 'Choose a route.'),
  frequency: shortText.min(1, 'Choose a frequency.'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1.').max(1000),
  refills: z.number().int().min(0).max(11, 'Refills must be 11 or fewer.'),
  pharmacy: shortText.optional(),
  allergyOverride: z.boolean().optional(),
});
/** Older clients sent a free-text dosage; still accepted. */
const legacyPrescriptionSchema = z.object({
  medication: shortText.min(1, 'Choose a medication.'),
  dosage: shortText.min(1, 'Enter a dosage.'),
  pharmacy: shortText.optional(),
  allergyOverride: z.boolean().optional(),
});

erxRouter.post('/encounter/:encounterId', (req, res) => {
  const encounterId = String(req.params.encounterId);
  const structured = prescriptionSchema.safeParse(req.body ?? {});
  const legacy = structured.success ? null : legacyPrescriptionSchema.safeParse(req.body ?? {});
  if (!structured.success && !legacy?.success) {
    res.status(400).json({ error: structured.error.issues.map((i) => i.message).join(' ') });
    return;
  }
  const encounter = editableEncounter(encounterId, res);
  if (!encounter) return;
  const rx = structured.success ? structured.data : legacy!.data!;
  const dosage = structured.success ? formatPrescriptionSig(structured.data) : legacy!.data!.dosage;
  const conflicts = findAllergyConflicts(rx.medication, parseAllergies(encounter.allergies_json).entries);
  if (conflicts.length > 0 && !rx.allergyOverride) {
    res.status(409).json({
      error: `Allergy conflict: ${conflicts.map((c) => c.reason).join(' ')} Review and confirm the override to send.`,
      conflicts,
    });
    return;
  }
  const id = uuid();
  const pharmacy = rx.pharmacy || PHARMACIES.riverbend;
  // Legacy free-text orders don't say how long they last; leave their supply unknown.
  const daysSupply = structured.success ? daysSupplyFor(structured.data.quantity, structured.data.frequency) : null;
  execute(
    'INSERT INTO erx_orders (id, encounter_id, medication, dosage, pharmacy, status, days_supply) VALUES (?, ?, ?, ?, ?, ?, ?)',
    id,
    encounterId,
    rx.medication,
    dosage,
    pharmacy,
    'sent',
    daysSupply,
  );
  if (conflicts.length > 0) {
    execute(
      'INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, details_json) VALUES (?, ?, ?, ?, ?, ?)',
      uuid(),
      req.user!.id,
      'erx.allergy_override',
      'erx_order',
      id,
      JSON.stringify({ encounterId, medication: rx.medication, allergies: conflicts.map((c) => c.allergy.substance) }),
    );
  }
  const row = queryOne('SELECT * FROM erx_orders WHERE id = ?', id)!;
  res.status(201).json({
    id,
    medication: row.medication,
    dosage: row.dosage,
    status: row.status,
    pharmacy: row.pharmacy,
    orderedAt: row.ordered_at,
    message: `Prescription sent to ${String(row.pharmacy)} (demo environment).`,
  });
});
