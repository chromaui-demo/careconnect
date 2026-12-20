import { v4 as uuid } from 'uuid';
import { execute, queryAll, queryOne } from './helpers.js';
import { ensureClaimNumbers } from '../services/claims.js';
import { expectedUnitFor } from '../services/lab-reference.js';
import { REFERENCE_LABS } from './demo-directory.js';

function addDays(iso: string, days: number): string {
  return new Date(Date.parse(iso) + days * 86_400_000).toISOString();
}

/** ERA lines that say "matched" but name no claim get the patient's claim the remit pays. */
function linkMatchedEraPayments() {
  const orphans = queryAll(
    `SELECT ep.id, ep.patient_name, e.received_at, e.payer_name FROM era_payments ep
     JOIN eras e ON e.id = ep.era_id WHERE ep.status = 'matched' AND ep.claim_id IS NULL`,
  );
  for (const p of orphans) {
    const claim = queryOne(
      `SELECT c.id FROM claims c JOIN patients pt ON pt.id = c.patient_id
       WHERE pt.first_name || ' ' || pt.last_name = ? AND c.status = 'submitted' AND c.submitted_at <= ?
         AND NOT EXISTS (SELECT 1 FROM era_payments x WHERE x.claim_id = c.id)
       ORDER BY c.submitted_at DESC LIMIT 1`,
      String(p.patient_name),
      String(p.received_at),
    );
    if (claim) {
      execute(
        'UPDATE era_payments SET claim_id = ?, posted_at = ?, adjustment_code = COALESCE(adjustment_code, ?) WHERE id = ?',
        String(claim.id),
        String(p.received_at),
        'CO-45',
        String(p.id),
      );
    } else {
      execute("UPDATE era_payments SET status = 'unmatched' WHERE id = ?", String(p.id));
    }
  }
}

const DENIAL_CODES = [
  { code: 'CO-197', reason: 'Precertification or authorization absent' },
  { code: 'CO-16', reason: 'Claim lacks information needed for adjudication: referring provider missing' },
  { code: 'CO-50', reason: 'Not deemed a medical necessity by the payer' },
];

/** A few payer denials, each carried on a real ERA from the payer the claim was billed to. */
function seedDenials() {
  if (queryOne("SELECT id FROM era_payments WHERE status = 'denied'")) return;
  const eras = queryAll('SELECT id, payer_name, received_at FROM eras ORDER BY received_at');
  eras.forEach((era, i) => {
    const denial = DENIAL_CODES[i % DENIAL_CODES.length];
    const claim = queryOne(
      `SELECT c.id, pt.first_name || ' ' || pt.last_name AS name FROM claims c JOIN patients pt ON pt.id = c.patient_id
       WHERE c.status = 'submitted' AND c.payer_name = ? AND c.submitted_at <= ?
         AND NOT EXISTS (SELECT 1 FROM era_payments x WHERE x.claim_id = c.id)
       ORDER BY c.submitted_at DESC LIMIT 1`,
      String(era.payer_name),
      String(era.received_at),
    );
    if (!claim) return;
    execute(
      `INSERT INTO era_payments (id, era_id, claim_id, patient_name, paid_amount, status, adjustment_code, adjustment_reason, posted_at)
       VALUES (?, ?, ?, ?, 0, 'denied', ?, ?, ?)`,
      uuid(),
      String(era.id),
      String(claim.id),
      String(claim.name),
      denial.code,
      denial.reason,
      String(era.received_at),
    );
    execute(
      "UPDATE claims SET status = 'denied', denial_reason = ?, denied_at = ? WHERE id = ?",
      `${denial.code} · ${denial.reason}`,
      String(era.received_at),
      String(claim.id),
    );
  });
}

/** One clearinghouse rejection: the claim never reached the payer, so no ERA carries it. */
function seedRejection() {
  if (queryOne("SELECT id FROM claims WHERE status = 'rejected'")) return;
  const claim = queryOne(
    `SELECT c.id, c.submitted_at FROM claims c WHERE c.status = 'submitted'
       AND NOT EXISTS (SELECT 1 FROM era_payments x WHERE x.claim_id = c.id)
     ORDER BY c.submitted_at DESC LIMIT 1`,
  );
  if (!claim?.submitted_at) return;
  execute(
    "UPDATE claims SET status = 'rejected', denial_reason = ?, denied_at = ? WHERE id = ?",
    'Clearinghouse rejection A7:164 · Subscriber member ID does not match payer records',
    addDays(String(claim.submitted_at), 1),
    String(claim.id),
  );
}

const PERFORMING_LABS = REFERENCE_LABS;

/**
 * Outside labs report the patient's name, birth date and sex and the ordering
 * clinician. Fill those for inbox rows that predate the columns, from the chart
 * the lab would have been sent, and correct units the old demo data stored as "%".
 */
function fillLabInboxIdentifiers() {
  const rows = queryAll(
    'SELECT id, patient_name, test_name, result_unit FROM unsolicited_lab_results WHERE reported_name IS NULL OR reported_dob IS NULL',
  );
  rows.forEach((r, i) => {
    const name = String(r.patient_name);
    const patient = queryOne(
      "SELECT id, date_of_birth, gender FROM patients WHERE first_name || ' ' || last_name = ? ORDER BY created_at LIMIT 1",
      name,
    );
    const provider = patient
      ? queryOne(
          `SELECT u.first_name, u.last_name FROM appointments a JOIN users u ON u.id = a.provider_id
           WHERE a.patient_id = ? ORDER BY a.scheduled_time DESC LIMIT 1`,
          String(patient.id),
        )
      : undefined;
    execute(
      `UPDATE unsolicited_lab_results SET reported_name = COALESCE(reported_name, ?), reported_dob = COALESCE(reported_dob, ?),
         reported_sex = COALESCE(reported_sex, ?), ordering_provider = COALESCE(ordering_provider, ?),
         performing_lab = COALESCE(performing_lab, ?) WHERE id = ?`,
      name,
      patient ? String(patient.date_of_birth) : null,
      patient ? String(patient.gender) : null,
      provider ? `Dr. ${provider.first_name} ${provider.last_name}` : null,
      PERFORMING_LABS[i % PERFORMING_LABS.length],
      String(r.id),
    );
  });
  for (const r of queryAll("SELECT id, test_name FROM unsolicited_lab_results WHERE result_unit = '%'")) {
    const unit = expectedUnitFor(String(r.test_name));
    if (unit && unit !== '%')
      execute('UPDATE unsolicited_lab_results SET result_unit = ? WHERE id = ?', unit, String(r.id));
  }
}

/** Idempotent: safe on every start, on a fresh seed and on an existing database. */
export function ensureBillingWorkflowData() {
  if (!queryOne('SELECT id FROM patients LIMIT 1')) return;
  ensureClaimNumbers();
  linkMatchedEraPayments();
  seedDenials();
  seedRejection();
  fillLabInboxIdentifiers();
}
