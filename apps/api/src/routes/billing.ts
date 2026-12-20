import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { execute, queryAll, queryOne } from '../db/helpers.js';
import { authRequired } from '../middleware/auth.js';
import { billingViewGuard, billingWriteGuard } from '../middleware/billing-access.js';
import {
  BILLED_STATUSES,
  ensureClaimNumbers,
  getClaim,
  listClaims,
  patientLedger,
  round2,
  scrubClaim,
} from '../services/claims.js';

export const billingRouter = Router();
billingRouter.use(authRequired);

billingRouter.get('/claims', billingViewGuard, (_req, res) => {
  ensureClaimNumbers();
  const claims = listClaims();
  // Drafts carry their scrub result so the worklist can offer "Ready to submit".
  res.json(
    claims.map((c) =>
      c.status === 'draft' || c.status === 'ready' || c.status === 'rejected'
        ? { ...c, scrubIssues: scrubClaim(c.id).filter((s) => !s.passed).length }
        : c,
    ),
  );
});

billingRouter.get('/claims/:id', billingViewGuard, (req, res) => {
  const claim = getClaim(String(req.params.id));
  if (!claim) {
    res.status(404).json({ error: 'Claim not found' });
    return;
  }
  const lines = queryAll('SELECT * FROM claim_line_items WHERE claim_id = ?', claim.id);
  res.json({
    ...claim,
    lineItems: lines.map((l) => ({
      id: l.id,
      cptCode: l.cpt_code,
      description: l.description,
      amount: l.amount,
      units: l.units,
    })),
  });
});

billingRouter.get('/claims/:id/scrub', billingViewGuard, (req, res) => {
  const id = String(req.params.id);
  if (!queryOne('SELECT id FROM claims WHERE id = ?', id)) {
    res.status(404).json({ error: 'Claim not found' });
    return;
  }
  const checks = scrubClaim(id);
  res.json({ passed: checks.every((c) => c.passed), checks });
});

billingRouter.post('/claims', billingWriteGuard, (req, res) => {
  const { encounterId, patientId, payerName, lineItems } = req.body as {
    encounterId: string;
    patientId: string;
    payerName?: string;
    lineItems: Array<{ cptCode: string; description?: string; amount: number; units?: number }>;
  };
  if (!encounterId || !patientId || !Array.isArray(lineItems) || lineItems.length === 0) {
    res.status(400).json({ error: 'A claim needs a visit, a patient and at least one service line.' });
    return;
  }
  const id = uuid();
  const total = lineItems.reduce((s, l) => s + Number(l.amount) * (l.units ?? 1), 0);
  execute(
    'INSERT INTO claims (id, encounter_id, patient_id, status, payer_name, total_amount) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    encounterId,
    patientId,
    'draft',
    payerName ?? 'Self Pay',
    round2(total),
  );
  for (const l of lineItems) {
    execute(
      'INSERT INTO claim_line_items (id, claim_id, cpt_code, description, amount, units) VALUES (?, ?, ?, ?, ?, ?)',
      uuid(),
      id,
      l.cptCode,
      l.description ?? '',
      l.amount,
      l.units ?? 1,
    );
  }
  ensureClaimNumbers();
  res.status(201).json({ id });
});

billingRouter.post('/claims/:id/submit', billingWriteGuard, (req, res) => {
  const id = String(req.params.id);
  const claim = getClaim(id);
  if (!claim) {
    res.status(404).json({ error: 'Claim not found' });
    return;
  }
  if (!['draft', 'ready', 'rejected'].includes(claim.status)) {
    res
      .status(409)
      .json({ error: `This claim is already ${claim.status}; only drafts and rejected claims can be submitted.` });
    return;
  }
  const checks = scrubClaim(id);
  const failed = checks.filter((c) => !c.passed);
  if (failed.length > 0) {
    res.status(422).json({
      error: `Not submitted: ${failed.map((f) => f.label.toLowerCase()).join('; ')}.`,
      checks,
    });
    return;
  }
  execute(
    "UPDATE claims SET status = 'submitted', submitted_at = ?, denial_reason = NULL, denied_at = NULL WHERE id = ?",
    new Date().toISOString(),
    id,
  );
  res.json({
    id,
    status: 'submitted',
    clearinghouse: 'Northgate Clearinghouse',
    message: `${claim.claimNumber ?? 'Claim'} accepted by the clearinghouse (demo environment).`,
  });
});

billingRouter.get('/eras', billingViewGuard, (_req, res) => {
  res.json(
    queryAll(
      `SELECT e.*,
        (SELECT COUNT(*) FROM era_payments p WHERE p.era_id = e.id) AS line_count,
        (SELECT COUNT(*) FROM era_payments p WHERE p.era_id = e.id AND p.status != 'unmatched') AS posted_count,
        (SELECT COALESCE(SUM(paid_amount), 0) FROM era_payments p WHERE p.era_id = e.id) AS paid_total
       FROM eras e ORDER BY e.received_at DESC`,
    ).map((e) => ({
      id: e.id,
      payerName: e.payer_name,
      checkNumber: e.check_number,
      totalAmount: e.total_amount,
      receivedAt: e.received_at,
      lineCount: Number(e.line_count),
      postedCount: Number(e.posted_count),
      paidTotal: Number(e.paid_total),
    })),
  );
});

billingRouter.get('/eras/:id', billingViewGuard, (req, res) => {
  const era = queryOne('SELECT * FROM eras WHERE id = ?', String(req.params.id));
  if (!era) {
    res.status(404).json({ error: 'ERA not found' });
    return;
  }
  const payments = queryAll('SELECT * FROM era_payments WHERE era_id = ? ORDER BY patient_name', String(req.params.id));
  res.json({
    id: era.id,
    payerName: era.payer_name,
    checkNumber: era.check_number,
    totalAmount: era.total_amount,
    receivedAt: era.received_at,
    payments: payments.map((p) => {
      const claim = p.claim_id ? getClaim(String(p.claim_id)) : null;
      // Unmatched lines list the patient's billed claims from this payer as match candidates.
      const candidates =
        p.status === 'unmatched'
          ? listClaims(
              `WHERE p.first_name || ' ' || p.last_name = ? AND c.status IN ('submitted','rejected','denied','paid')`,
              String(p.patient_name ?? ''),
            ).map((c) => ({
              id: c.id,
              claimNumber: c.claimNumber,
              dateOfService: c.dateOfService,
              payerName: c.payerName,
              totalAmount: c.totalAmount,
              patientDob: c.patientDob,
            }))
          : [];
      return {
        id: p.id,
        claimId: p.claim_id,
        claimNumber: claim?.claimNumber ?? null,
        patientName: p.patient_name,
        paidAmount: p.paid_amount,
        status: p.status,
        adjustmentCode: p.adjustment_code ?? null,
        adjustmentReason: p.adjustment_reason ?? null,
        candidates,
      };
    }),
  });
});

billingRouter.get('/charge-items', billingViewGuard, (_req, res) => {
  res.json(
    queryAll('SELECT * FROM charge_item_definitions WHERE active = 1 ORDER BY cpt_code').map((c) => ({
      id: c.id,
      cptCode: c.cpt_code,
      description: c.description,
      defaultAmount: c.default_amount,
    })),
  );
});

/** Patients with an open balance, aged 0–30 / 31–60 / 61–90 / 90+ days from the date of service. */
billingRouter.get('/patient-ar', billingViewGuard, (_req, res) => {
  const patients = queryAll(
    `SELECT DISTINCT p.id, p.first_name, p.last_name, p.date_of_birth, p.mrn FROM patients p
     JOIN claims c ON c.patient_id = p.id WHERE c.status IN (${BILLED_STATUSES.map(() => '?').join(',')})`,
    ...BILLED_STATUSES,
  );
  const rows = patients
    .map((p) => {
      const ledger = patientLedger(String(p.id));
      const lastPayment = queryOne(
        `SELECT MAX(d) AS d FROM (
           SELECT paid_at AS d FROM manual_payments WHERE patient_id = ?
           UNION ALL SELECT e.received_at FROM era_payments ep JOIN eras e ON e.id = ep.era_id
             JOIN claims c ON c.id = ep.claim_id WHERE c.patient_id = ? AND ep.paid_amount > 0)`,
        String(p.id),
        String(p.id),
      );
      const lastStatement = queryOne(
        'SELECT sent_at, amount FROM patient_statements WHERE patient_id = ? ORDER BY sent_at DESC LIMIT 1',
        String(p.id),
      );
      return {
        patientId: String(p.id),
        name: `${p.first_name} ${p.last_name}`,
        dateOfBirth: p.date_of_birth ? String(p.date_of_birth) : null,
        mrn: p.mrn ? String(p.mrn) : null,
        balance: ledger.balance,
        aging: ledger.aging,
        openClaims: ledger.openClaims.length,
        lastPaymentAt: lastPayment?.d ? String(lastPayment.d) : null,
        lastStatementAt: lastStatement?.sent_at ? String(lastStatement.sent_at) : null,
      };
    })
    .filter((r) => r.balance > 0)
    .sort((a, b) => b.balance - a.balance);
  res.json(rows);
});

/** Charges billed (by date of service) and money received (ERA remits and patient payments), by month. */
billingRouter.get('/summary/monthly', billingViewGuard, (_req, res) => {
  const months = new Map<
    string,
    { month: string; charges: number; insurancePayments: number; patientPayments: number }
  >();
  const bucket = (iso: string) => {
    const month = iso.slice(0, 7);
    if (!months.has(month)) months.set(month, { month, charges: 0, insurancePayments: 0, patientPayments: 0 });
    return months.get(month)!;
  };
  for (const c of listClaims(`WHERE c.status IN ('submitted','rejected','denied','paid')`)) {
    bucket(c.dateOfService).charges += c.totalAmount;
  }
  for (const p of queryAll(
    `SELECT e.received_at AS d, ep.paid_amount AS amount FROM era_payments ep JOIN eras e ON e.id = ep.era_id WHERE ep.paid_amount > 0`,
  )) {
    bucket(String(p.d)).insurancePayments += Number(p.amount);
  }
  for (const p of queryAll('SELECT paid_at AS d, amount FROM manual_payments')) {
    bucket(String(p.d)).patientPayments += Number(p.amount);
  }
  res.json(
    [...months.values()]
      .sort((a, b) => a.month.localeCompare(b.month))
      .map((m) => ({
        month: m.month,
        charges: round2(m.charges),
        insurancePayments: round2(m.insurancePayments),
        patientPayments: round2(m.patientPayments),
        payments: round2(m.insurancePayments + m.patientPayments),
      })),
  );
});
