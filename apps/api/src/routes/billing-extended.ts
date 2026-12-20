import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { execute, queryAll, queryOne } from '../db/helpers.js';
import { computePatientBalance } from '../services/billing-balance.js';
import { CLAIM_STATUSES, getClaim, isValidIcd10, listClaims, round2, scrubClaim } from '../services/claims.js';
import { parseEra835 } from '../services/era-835.js';
import { authRequired } from '../middleware/auth.js';
import { billingViewGuard, billingWriteGuard } from '../middleware/billing-access.js';

export const billingExtendedRouter = Router();
billingExtendedRouter.use(authRequired);

// --- Claims extended ---
billingExtendedRouter.patch('/claims/:id', billingWriteGuard, (req, res) => {
  const id = String(req.params.id);
  const { status, payerName, arStage, claimType } = req.body;
  if (status !== undefined && !(CLAIM_STATUSES as readonly string[]).includes(String(status))) {
    res.status(400).json({ error: `Unknown claim status "${status}".` });
    return;
  }
  execute(
    `UPDATE claims SET status = COALESCE(?, status), payer_name = COALESCE(?, payer_name),
    ar_stage = COALESCE(?, ar_stage), claim_type = COALESCE(?, claim_type) WHERE id = ?`,
    status,
    payerName,
    arStage,
    claimType,
    id,
  );
  const claim = getClaim(id);
  if (!claim) {
    res.status(404).json({ error: 'Claim not found' });
    return;
  }
  res.json(claim);
});

billingExtendedRouter.post('/claims/:id/notes', billingWriteGuard, (req, res) => {
  const claimId = String(req.params.id);
  const { body } = req.body as { body?: string };
  const text = String(body ?? '').trim();
  if (!text) {
    res.status(400).json({ error: 'Write the note before saving it.' });
    return;
  }
  const author = req.user ? `${req.user.firstName ?? ''} ${req.user.lastName ?? ''}`.trim() || req.user.email : 'Staff';
  const id = uuid();
  execute('INSERT INTO claim_notes (id, claim_id, body, author_name) VALUES (?, ?, ?, ?)', id, claimId, text, author);
  res.status(201).json({ id });
});

billingExtendedRouter.get('/claims/:id/notes', billingViewGuard, (req, res) => {
  res.json(
    queryAll('SELECT * FROM claim_notes WHERE claim_id = ? ORDER BY created_at DESC', String(req.params.id)).map(
      (n) => ({
        id: n.id,
        body: n.body,
        authorName: n.author_name,
        createdAt: n.created_at,
      }),
    ),
  );
});

billingExtendedRouter.post('/claims/:id/diagnoses', billingWriteGuard, (req, res) => {
  const claimId = String(req.params.id);
  const { icdCode, description } = req.body as { icdCode?: string; description?: string };
  const code = String(icdCode ?? '')
    .trim()
    .toUpperCase();
  if (!isValidIcd10(code)) {
    res.status(400).json({
      error: `"${code || '(blank)'}" is not an ICD-10 code. Use a letter, two digits and an optional decimal part, e.g. E11.9.`,
    });
    return;
  }
  if (queryOne('SELECT id FROM claim_diagnoses WHERE claim_id = ? AND icd_code = ?', claimId, code)) {
    res.status(409).json({ error: `${code} is already on this claim.` });
    return;
  }
  const id = uuid();
  execute(
    'INSERT INTO claim_diagnoses (id, claim_id, icd_code, description) VALUES (?, ?, ?, ?)',
    id,
    claimId,
    code,
    String(description ?? '').trim(),
  );
  res.status(201).json({ id });
});

billingExtendedRouter.delete('/claims/:id/diagnoses/:dxId', billingWriteGuard, (req, res) => {
  execute('DELETE FROM claim_diagnoses WHERE id = ? AND claim_id = ?', String(req.params.dxId), String(req.params.id));
  res.json({ ok: true });
});

billingExtendedRouter.get('/claims/:id/diagnoses', billingViewGuard, (req, res) => {
  res.json(
    queryAll('SELECT * FROM claim_diagnoses WHERE claim_id = ?', String(req.params.id)).map((d) => ({
      id: d.id,
      icdCode: d.icd_code,
      description: d.description,
    })),
  );
});

billingExtendedRouter.post('/claims/:id/tags/:tagId', billingWriteGuard, (req, res) => {
  execute(
    'INSERT OR IGNORE INTO claim_tag_links (claim_id, tag_id) VALUES (?, ?)',
    String(req.params.id),
    String(req.params.tagId),
  );
  res.json({ ok: true });
});

billingExtendedRouter.delete('/claims/:id/tags/:tagId', billingWriteGuard, (req, res) => {
  execute(
    'DELETE FROM claim_tag_links WHERE claim_id = ? AND tag_id = ?',
    String(req.params.id),
    String(req.params.tagId),
  );
  res.json({ ok: true });
});

billingExtendedRouter.get('/claims/:id/export-x12', billingViewGuard, (req, res) => {
  const claim = getClaim(String(req.params.id));
  if (!claim) {
    res.status(404).json({ error: 'Claim not found' });
    return;
  }
  const lines = queryAll('SELECT * FROM claim_line_items WHERE claim_id = ?', claim.id);
  const dx = queryAll('SELECT icd_code FROM claim_diagnoses WHERE claim_id = ?', claim.id).map((d) =>
    String(d.icd_code).replace('.', ''),
  );
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const dos = claim.dateOfService.slice(0, 10).replace(/-/g, '');
  const [last, ...first] = claim.patientName.split(' ').reverse();
  const segments = [
    `ISA*00*          *00*          *ZZ*CARECONNECT    *ZZ*DEMO-CLEARING  *${today.slice(2)}*1200*^*00501*000000001*0*T*:`,
    `GS*HC*CARECONNECT*DEMO-CLEARING*${today}*1200*1*X*005010X222A1`,
    'ST*837*0001*005010X222A1',
    `NM1*PR*2*${(claim.payerName ?? 'SELF PAY').toUpperCase()}*****PI*00000`,
    `NM1*IL*1*${last.toUpperCase()}*${first.reverse().join(' ').toUpperCase()}****MI*${claim.patientMrn ?? ''}`,
    `CLM*${claim.claimNumber ?? claim.id}*${claim.totalAmount.toFixed(2)}***11:B:1*Y*A*Y*Y`,
    `DTP*472*D8*${dos}`,
    ...(dx.length ? [`HI*${dx.map((c, i) => `${i === 0 ? 'ABK' : 'ABF'}:${c}`).join('*')}`] : []),
    ...lines.flatMap((l, i) => [
      `LX*${i + 1}`,
      `SV1*HC:${l.cpt_code}*${Number(l.amount).toFixed(2)}*UN*${l.units ?? 1}***1`,
    ]),
    `SE*${8 + dx.length + lines.length * 2}*0001`,
    'GE*1*1',
    'IEA*1*000000001',
  ];
  res.type('text/plain').send(segments.join('~\n') + '~');
});

// --- ERA extended ---
billingExtendedRouter.post('/eras/import', billingWriteGuard, (req, res) => {
  const { x12Content } = req.body as { x12Content?: string };
  const parsed = parseEra835(String(x12Content ?? ''));
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  const era = parsed.era;
  if (era.checkNumber && queryOne('SELECT id FROM eras WHERE check_number = ?', era.checkNumber)) {
    res.status(409).json({ error: `An ERA for check ${era.checkNumber} is already imported.` });
    return;
  }
  const eraId = uuid();
  const receivedAt = new Date().toISOString();
  execute(
    'INSERT INTO eras (id, payer_name, check_number, total_amount, received_at) VALUES (?, ?, ?, ?, ?)',
    eraId,
    era.payerName,
    era.checkNumber,
    era.totalPaid,
    receivedAt,
  );
  let matched = 0;
  for (const line of era.claims) {
    // CLP01 carries our claim number, so lines for claims we sent post themselves.
    const claim = queryOne('SELECT id FROM claims WHERE claim_number = ? OR id = ?', line.claimRef, line.claimRef);
    const denied = line.statusCode === '4';
    const status = claim ? (denied ? 'denied' : 'matched') : 'unmatched';
    if (claim) matched += 1;
    execute(
      `INSERT INTO era_payments (id, era_id, claim_id, patient_name, paid_amount, status, adjustment_code, adjustment_reason, posted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      uuid(),
      eraId,
      claim ? String(claim.id) : null,
      line.patientName,
      line.paid,
      status,
      line.adjustmentCode,
      line.adjustmentReason,
      claim ? receivedAt : null,
    );
    if (claim && denied) {
      execute(
        "UPDATE claims SET status = 'denied', denial_reason = ?, denied_at = ? WHERE id = ?",
        `${line.adjustmentCode ?? 'Denied'}${line.adjustmentReason ? ` · ${line.adjustmentReason}` : ''}`,
        receivedAt,
        String(claim.id),
      );
    }
  }
  res.status(201).json({
    id: eraId,
    payerName: era.payerName,
    checkNumber: era.checkNumber,
    totalAmount: era.totalPaid,
    lines: era.claims.length,
    matched,
  });
});

billingExtendedRouter.post('/eras/:eraId/payments/:paymentId/match', billingWriteGuard, (req, res) => {
  const { claimId } = req.body as { claimId?: string };
  const payment = queryOne(
    'SELECT * FROM era_payments WHERE id = ? AND era_id = ?',
    String(req.params.paymentId),
    String(req.params.eraId),
  );
  const claim = claimId ? getClaim(String(claimId)) : null;
  if (!payment || !claim) {
    res.status(404).json({ error: 'ERA line or claim not found' });
    return;
  }
  if (payment.patient_name && String(payment.patient_name) !== claim.patientName) {
    res.status(409).json({
      error: `This remit is for ${payment.patient_name}; ${claim.claimNumber} belongs to ${claim.patientName}.`,
    });
    return;
  }
  execute(
    "UPDATE era_payments SET claim_id = ?, status = 'matched', posted_at = ?, adjustment_code = COALESCE(adjustment_code, 'CO-45') WHERE id = ?",
    claim.id,
    new Date().toISOString(),
    String(payment.id),
  );
  res.json({ ok: true });
});

billingExtendedRouter.post('/eras/:eraId/payments/:paymentId/unmatch', billingWriteGuard, (req, res) => {
  execute(
    'UPDATE era_payments SET claim_id = NULL, status = ?, posted_at = NULL WHERE id = ? AND era_id = ?',
    'unmatched',
    String(req.params.paymentId),
    String(req.params.eraId),
  );
  res.json({ ok: true });
});

billingExtendedRouter.get('/eras/:eraId/claims/:claimId', billingViewGuard, (req, res) => {
  const payment = queryOne(
    'SELECT * FROM era_payments WHERE era_id = ? AND claim_id = ?',
    String(req.params.eraId),
    String(req.params.claimId),
  );
  const claim = getClaim(String(req.params.claimId));
  if (!payment || !claim) {
    res.status(404).json({ error: 'Remit for this claim not found' });
    return;
  }
  const paid = Number(payment.paid_amount);
  const adjustment = round2(claim.totalAmount - paid);
  const code = payment.adjustment_code ? String(payment.adjustment_code) : 'CO-45';
  const era = queryOne('SELECT payer_name, check_number, received_at FROM eras WHERE id = ?', String(req.params.eraId));
  res.json({
    claimId: claim.id,
    claimNumber: claim.claimNumber,
    patientName: payment.patient_name,
    payerName: era?.payer_name ?? claim.payerName,
    checkNumber: era?.check_number ?? null,
    receivedAt: era?.received_at ?? null,
    dateOfService: claim.dateOfService,
    chargedAmount: claim.totalAmount,
    paidAmount: paid,
    status: payment.status,
    adjustments:
      adjustment > 0
        ? [
            {
              code,
              amount: adjustment,
              description: payment.adjustment_reason
                ? String(payment.adjustment_reason)
                : code === 'CO-45'
                  ? 'Charge exceeds the payer fee schedule (contractual adjustment)'
                  : 'Adjustment',
            },
          ]
        : [],
  });
});

// --- Billing patients ---
billingExtendedRouter.get('/patients', billingViewGuard, (req, res) => {
  const search = (req.query.search as string)?.toLowerCase();
  let rows = queryAll('SELECT * FROM patients ORDER BY last_name');
  if (search)
    rows = rows.filter(
      (p) =>
        `${p.first_name} ${p.last_name}`.toLowerCase().includes(search) ||
        String(p.mrn ?? '')
          .toLowerCase()
          .includes(search),
    );
  res.json(rows.map(mapBillingPatient));
});

billingExtendedRouter.get('/patients/:id', billingViewGuard, (req, res) => {
  const row = queryOne('SELECT * FROM patients WHERE id = ?', String(req.params.id));
  if (!row) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  const coverages = queryAll(
    'SELECT * FROM patient_coverages WHERE patient_id = ? AND active = 1',
    String(req.params.id),
  );
  const claims = listClaims('WHERE c.patient_id = ?', String(req.params.id));
  const payments = queryAll(
    'SELECT COALESCE(SUM(amount),0) as total FROM manual_payments WHERE patient_id = ?',
    String(req.params.id),
  );
  res.json({
    ...mapBillingPatient(row),
    coverages: coverages.map(mapCoverage),
    claims,
    mrn: row.mrn ?? null,
    payments: queryAll(
      'SELECT * FROM manual_payments WHERE patient_id = ? ORDER BY paid_at DESC',
      String(req.params.id),
    ).map(mapPayment),
    balance: computePatientBalance(String(req.params.id)),
    pendingPayments: payments[0]?.total ?? 0,
  });
});

billingExtendedRouter.post('/patients/:id/coverages', billingWriteGuard, (req, res) => {
  const { payerName, memberId, groupNumber, rank } = req.body as Record<string, string | number | undefined>;
  if (!String(payerName ?? '').trim() || !String(memberId ?? '').trim()) {
    res.status(400).json({ error: 'Enter both the payer and the member ID.' });
    return;
  }
  const id = uuid();
  execute(
    'INSERT INTO patient_coverages (id, patient_id, payer_name, member_id, group_number, rank) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    String(req.params.id),
    String(payerName).trim(),
    String(memberId).trim(),
    groupNumber ? String(groupNumber) : null,
    Number(rank ?? 1),
  );
  res.status(201).json({ id });
});

billingExtendedRouter.post('/patient-ar/:patientId/payments', billingWriteGuard, (req, res) => {
  const patientId = String(req.params.patientId);
  const { amount, method, claimId, note, reference, allowOverpayment } = req.body as {
    amount?: number;
    method?: string;
    claimId?: string;
    note?: string;
    reference?: string;
    allowOverpayment?: boolean;
  };
  if (!queryOne('SELECT id FROM patients WHERE id = ?', patientId)) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const value = round2(Number(amount));
  if (!Number.isFinite(value) || value <= 0) {
    res.status(400).json({ error: 'Enter a payment amount greater than $0.00.' });
    return;
  }
  if (!PAYMENT_METHODS.includes(String(method))) {
    res.status(400).json({ error: `Choose a payment method: ${PAYMENT_METHODS.join(', ')}.` });
    return;
  }
  const before = computePatientBalance(patientId);
  if (value > before && !allowOverpayment) {
    res.status(422).json({
      error: `$${value.toFixed(2)} is more than the $${before.toFixed(2)} balance. Confirm the overpayment to record a credit.`,
      balance: before,
    });
    return;
  }
  const id = uuid();
  const paidAt = new Date().toISOString();
  const memo = [reference ? `Ref ${String(reference).trim()}` : '', note ? String(note).trim() : '']
    .filter(Boolean)
    .join(' · ');
  execute(
    'INSERT INTO manual_payments (id, patient_id, claim_id, amount, method, note, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    id,
    patientId,
    claimId ?? null,
    value,
    String(method),
    memo || null,
    paidAt,
  );
  res
    .status(201)
    .json({ id, amount: value, method, paidAt, previousBalance: before, balance: computePatientBalance(patientId) });
});

billingExtendedRouter.post('/patient-ar/:patientId/statements', billingWriteGuard, (req, res) => {
  const patientId = String(req.params.patientId);
  const balance = computePatientBalance(patientId);
  if (balance <= 0) {
    res.status(400).json({ error: 'There is no balance to put on a statement.' });
    return;
  }
  const id = uuid();
  const sentAt = new Date().toISOString();
  const by = req.user ? `${req.user.firstName ?? ''} ${req.user.lastName ?? ''}`.trim() : null;
  execute(
    'INSERT INTO patient_statements (id, patient_id, amount, sent_at, sent_by) VALUES (?, ?, ?, ?, ?)',
    id,
    patientId,
    balance,
    sentAt,
    by,
  );
  res.status(201).json({ id, amount: balance, sentAt });
});

// --- Master data CRUD ---
const masterCrud = [
  { path: 'billing-providers', table: 'billing_providers', fields: ['name', 'npi', 'tax_id', 'organization'] },
  { path: 'rendering-providers', table: 'rendering_providers', fields: ['name', 'npi', 'specialty'] },
  { path: 'service-facilities', table: 'service_facilities', fields: ['name', 'npi', 'address'] },
  { path: 'tags', table: 'billing_tags', fields: ['name', 'color'] },
] as const;

for (const m of masterCrud) {
  billingExtendedRouter.get(`/${m.path}`, billingViewGuard, (_req, res) => {
    const where = m.table === 'billing_tags' ? '' : ' WHERE active = 1';
    res.json(queryAll(`SELECT * FROM ${m.table}${where} ORDER BY name`).map((r) => mapRow(r, m.table)));
  });
  billingExtendedRouter.post(`/${m.path}`, billingWriteGuard, (req, res) => {
    const id = uuid();
    const body = req.body as Record<string, unknown>;
    if (!String(body.name ?? '').trim()) {
      res.status(400).json({ error: 'Enter a name.' });
      return;
    }
    if (body.npi && !/^\d{10}$/.test(String(body.npi))) {
      res.status(400).json({ error: 'An NPI is 10 digits.' });
      return;
    }
    if (m.table === 'billing_providers') {
      execute(
        'INSERT INTO billing_providers (id, name, npi, tax_id, organization) VALUES (?, ?, ?, ?, ?)',
        id,
        String(body.name ?? ''),
        body.npi ? String(body.npi) : null,
        body.taxId ? String(body.taxId) : null,
        body.organization ? 1 : 0,
      );
    } else if (m.table === 'rendering_providers') {
      execute(
        'INSERT INTO rendering_providers (id, name, npi, specialty) VALUES (?, ?, ?, ?)',
        id,
        String(body.name ?? ''),
        body.npi ? String(body.npi) : null,
        body.specialty ? String(body.specialty) : null,
      );
    } else if (m.table === 'service_facilities') {
      execute(
        'INSERT INTO service_facilities (id, name, npi, address) VALUES (?, ?, ?, ?)',
        id,
        String(body.name ?? ''),
        body.npi ? String(body.npi) : null,
        body.address ? String(body.address) : null,
      );
    } else {
      execute(
        'INSERT INTO billing_tags (id, name, color) VALUES (?, ?, ?)',
        id,
        String(body.name ?? ''),
        String(body.color ?? '#457B9D'),
      );
    }
    res.status(201).json({ id });
  });
}

billingExtendedRouter.get('/charge-masters', billingViewGuard, (_req, res) => {
  res.json(
    queryAll('SELECT * FROM charge_item_definitions WHERE active = 1 ORDER BY cpt_code').map((c) => ({
      id: c.id,
      cptCode: c.cpt_code,
      description: c.description,
      defaultAmount: c.default_amount,
    })),
  );
});

billingExtendedRouter.post('/charge-masters', billingWriteGuard, (req, res) => {
  const { cptCode, description, defaultAmount } = req.body as Record<string, unknown>;
  if (!/^[0-9]{4}[0-9A-Z]$/.test(String(cptCode ?? ''))) {
    res.status(400).json({ error: 'A CPT code is five characters, e.g. 99213.' });
    return;
  }
  if (!String(description ?? '').trim()) {
    res.status(400).json({ error: 'Enter a description.' });
    return;
  }
  if (!(Number(defaultAmount) > 0)) {
    res.status(400).json({ error: 'Enter a default charge greater than $0.00.' });
    return;
  }
  const id = uuid();
  execute(
    'INSERT INTO charge_item_definitions (id, cpt_code, description, default_amount) VALUES (?, ?, ?, ?)',
    id,
    String(cptCode),
    String(description).trim(),
    round2(Number(defaultAmount)),
  );
  res.status(201).json({ id });
});

// --- Rules engine ---
billingExtendedRouter.get('/rules/:engine', billingViewGuard, (req, res) => {
  res.json(
    queryAll('SELECT * FROM billing_rules WHERE engine = ? ORDER BY sort_order', String(req.params.engine)).map(
      mapRule,
    ),
  );
});

billingExtendedRouter.post('/rules/:engine', billingWriteGuard, (req, res) => {
  const { name, sortOrder, conditions, actions } = req.body;
  if (!String(name ?? '').trim()) {
    res.status(400).json({ error: 'Enter a rule name.' });
    return;
  }
  const id = uuid();
  execute(
    'INSERT INTO billing_rules (id, engine, name, sort_order, conditions_json, actions_json) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    String(req.params.engine),
    name,
    sortOrder ?? 0,
    JSON.stringify(conditions ?? {}),
    JSON.stringify(actions ?? []),
  );
  res.status(201).json({ id });
});

billingExtendedRouter.patch('/rules/:engine/:id', billingWriteGuard, (req, res) => {
  const { name, enabled, sortOrder, conditions, actions } = req.body;
  execute(
    `UPDATE billing_rules SET name = COALESCE(?, name), enabled = COALESCE(?, enabled),
    sort_order = COALESCE(?, sort_order), conditions_json = COALESCE(?, conditions_json),
    actions_json = COALESCE(?, actions_json) WHERE id = ?`,
    name,
    enabled === undefined || enabled === null ? null : enabled ? 1 : 0,
    sortOrder,
    conditions ? JSON.stringify(conditions) : null,
    actions ? JSON.stringify(actions) : null,
    String(req.params.id),
  );
  res.json({ ok: true });
});

billingExtendedRouter.post('/rules/:engine/run', billingWriteGuard, (req, res) => {
  const engine = String(req.params.engine);
  const { claimIds } = req.body as { claimIds: string[] };
  const rules = queryAll('SELECT * FROM billing_rules WHERE engine = ? AND enabled = 1 ORDER BY sort_order', engine);
  const results: Array<{
    claimId: string;
    claimNumber: string | null;
    passed: boolean;
    applied: string[];
    failures: string[];
  }> = [];
  for (const claimId of claimIds ?? []) {
    const applied: string[] = [];
    const claim = getClaim(claimId);
    if (!claim) continue;
    // A rule may only move a claim toward submission when the claim passes the scrubber.
    const failures =
      engine === 'claim-submission'
        ? scrubClaim(claimId)
            .filter((c) => !c.passed)
            .map((c) => (c.detail ? `${c.label}: ${c.detail}` : c.label))
        : [];
    if (failures.length > 0) {
      results.push({ claimId, claimNumber: claim.claimNumber, passed: false, applied, failures });
      continue;
    }
    for (const rule of rules) {
      const actions = JSON.parse(String(rule.actions_json)) as Array<{
        type: string;
        field?: string;
        value?: string;
        tag?: string;
      }>;
      for (const action of actions) {
        if (action.type === 'setField' && action.field === 'status') {
          const next = action.value ?? 'submitted';
          execute(
            "UPDATE claims SET status = ?, submitted_at = CASE WHEN ? = 'submitted' THEN ? ELSE submitted_at END WHERE id = ?",
            next,
            next,
            new Date().toISOString(),
            claimId,
          );
          applied.push(`${rule.name}: status set to ${next}`);
        }
        if (action.type === 'applyTag' && action.tag) {
          const tag = queryOne('SELECT id FROM billing_tags WHERE name = ?', action.tag);
          if (tag)
            execute('INSERT OR IGNORE INTO claim_tag_links (claim_id, tag_id) VALUES (?, ?)', claimId, String(tag.id));
          applied.push(`${rule.name}: tagged ${action.tag}`);
        }
      }
    }
    results.push({ claimId, claimNumber: claim.claimNumber, passed: true, applied, failures: [] });
  }
  res.json({ engine, results });
});

const PAYMENT_METHODS = ['cash', 'check', 'card', 'ach', 'portal'];

function mapPayment(row: Record<string, unknown>) {
  return {
    id: row.id,
    amount: row.amount,
    method: row.method,
    claimId: row.claim_id ?? null,
    note: row.note ?? null,
    paidAt: row.paid_at,
  };
}

function mapBillingPatient(row: Record<string, unknown>) {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    dateOfBirth: row.date_of_birth,
    gender: row.gender,
    mrn: row.mrn ?? null,
    balance: computePatientBalance(String(row.id)),
  };
}

function mapCoverage(row: Record<string, unknown>) {
  return {
    id: row.id,
    payerName: row.payer_name,
    memberId: row.member_id,
    groupNumber: row.group_number,
    rank: row.rank,
  };
}

function mapRule(row: Record<string, unknown>) {
  return {
    id: row.id,
    engine: row.engine,
    name: row.name,
    sortOrder: row.sort_order,
    enabled: row.enabled === 1,
    conditions: JSON.parse(String(row.conditions_json)),
    actions: JSON.parse(String(row.actions_json)),
  };
}

function mapRow(row: Record<string, unknown>, table: string) {
  if (table === 'billing_providers')
    return { id: row.id, name: row.name, npi: row.npi, taxId: row.tax_id, organization: row.organization === 1 };
  if (table === 'rendering_providers') return { id: row.id, name: row.name, npi: row.npi, specialty: row.specialty };
  if (table === 'service_facilities') return { id: row.id, name: row.name, npi: row.npi, address: row.address };
  return { id: row.id, name: row.name, color: row.color };
}
