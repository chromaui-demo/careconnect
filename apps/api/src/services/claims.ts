import { execute, queryAll, queryOne } from '../db/helpers.js';

/** Claim lifecycle: draft → ready → submitted → paid, or rejected (clearinghouse) / denied (payer). */
export const CLAIM_STATUSES = ['draft', 'ready', 'submitted', 'rejected', 'denied', 'paid'] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];

/** Statuses that have left the practice: they count as billed charges and accounts receivable. */
export const BILLED_STATUSES: ClaimStatus[] = ['submitted', 'rejected', 'denied', 'paid'];

const ICD10_CATEGORY = /^[A-TV-Z][0-9][0-9A-Z]$/;
const ICD10_SUBCATEGORY = /^[0-9A-Z]{1,4}$/;
const CPT = /^[0-9]{4}[0-9A-Z]$/;

export function isValidIcd10(code: string): boolean {
  const [category, subcategory, ...rest] = code.trim().toUpperCase().split('.');
  if (rest.length > 0 || !ICD10_CATEGORY.test(category)) return false;
  return subcategory === undefined || ICD10_SUBCATEGORY.test(subcategory);
}

/**
 * Every claim query starts here so the list, the detail, the patient pages and
 * the AR all read the same date of service, provider and payment totals.
 */
export const CLAIM_SELECT = `
  SELECT c.*, p.first_name, p.last_name, p.date_of_birth, p.mrn,
    a.scheduled_time AS service_time,
    u.first_name AS provider_first, u.last_name AS provider_last,
    (SELECT COALESCE(SUM(ep.paid_amount), 0) FROM era_payments ep
      WHERE ep.claim_id = c.id AND ep.status IN ('matched', 'denied')) AS insurance_paid,
    (SELECT COALESCE(SUM(mp.amount), 0) FROM manual_payments mp WHERE mp.claim_id = c.id) AS patient_paid
  FROM claims c
  JOIN patients p ON p.id = c.patient_id
  LEFT JOIN encounters e ON e.id = c.encounter_id
  LEFT JOIN appointments a ON a.id = e.appointment_id
  LEFT JOIN users u ON u.id = a.provider_id`;

function ageInDays(iso: string | null): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((Date.now() - t) / 86_400_000));
}

export function mapClaimRow(row: Record<string, unknown>) {
  const tags = queryAll(
    'SELECT t.name FROM billing_tags t JOIN claim_tag_links l ON l.tag_id = t.id WHERE l.claim_id = ? ORDER BY t.name',
    String(row.id),
  ).map((t) => String(t.name));
  const status = String(row.status);
  const total = Number(row.total_amount ?? 0);
  const insurancePaid = Number(row.insurance_paid ?? 0);
  const patientPaid = Number(row.patient_paid ?? 0);
  const billed = (BILLED_STATUSES as string[]).includes(status);
  const dateOfService = row.service_time ? String(row.service_time) : String(row.created_at);
  return {
    id: String(row.id),
    claimNumber: row.claim_number ? String(row.claim_number) : null,
    encounterId: String(row.encounter_id),
    patientId: String(row.patient_id),
    patientName: `${row.first_name} ${row.last_name}`,
    patientDob: row.date_of_birth ? String(row.date_of_birth) : null,
    patientMrn: row.mrn ? String(row.mrn) : null,
    status,
    payerName: row.payer_name ? String(row.payer_name) : null,
    totalAmount: total,
    dateOfService,
    ageDays: ageInDays(dateOfService),
    renderingProvider: row.provider_last ? `Dr. ${row.provider_first} ${row.provider_last}` : null,
    submittedAt: row.submitted_at ? String(row.submitted_at) : null,
    createdAt: String(row.created_at),
    denialReason: row.denial_reason ? String(row.denial_reason) : null,
    deniedAt: row.denied_at ? String(row.denied_at) : null,
    insurancePaid,
    patientPaid,
    balance: billed ? Math.max(0, round2(total - insurancePaid - patientPaid)) : 0,
    arStage: row.ar_stage ? String(row.ar_stage) : 'insurance',
    claimType: row.claim_type ? String(row.claim_type) : 'professional',
    tags,
  };
}

export type MappedClaim = ReturnType<typeof mapClaimRow>;

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function getClaim(id: string): MappedClaim | null {
  const row = queryOne(`${CLAIM_SELECT} WHERE c.id = ?`, id);
  return row ? mapClaimRow(row) : null;
}

export function listClaims(where = '', ...params: string[]): MappedClaim[] {
  return queryAll(`${CLAIM_SELECT} ${where} ORDER BY c.created_at DESC`, ...params).map(mapClaimRow);
}

/** Claim numbers read "CLM-00042", assigned oldest claim first so they never change once given. */
export function ensureClaimNumbers(): void {
  const missing = queryAll('SELECT id FROM claims WHERE claim_number IS NULL ORDER BY created_at, rowid');
  if (missing.length === 0) return;
  const top = queryOne(
    "SELECT MAX(CAST(SUBSTR(claim_number, 5) AS INTEGER)) AS n FROM claims WHERE claim_number LIKE 'CLM-%'",
  );
  let next = Number(top?.n ?? 0);
  for (const row of missing) {
    next += 1;
    execute('UPDATE claims SET claim_number = ? WHERE id = ?', `CLM-${String(next).padStart(5, '0')}`, String(row.id));
  }
}

export interface ScrubCheck {
  id: string;
  label: string;
  passed: boolean;
  detail?: string;
}

/** Pre-submission checks a clearinghouse would otherwise reject the claim for. */
export function scrubClaim(claimId: string): ScrubCheck[] {
  const claim = queryOne(`${CLAIM_SELECT} WHERE c.id = ?`, claimId);
  if (!claim) return [];
  const lines = queryAll('SELECT cpt_code, amount, units FROM claim_line_items WHERE claim_id = ?', claimId);
  const dx = queryAll('SELECT icd_code FROM claim_diagnoses WHERE claim_id = ?', claimId).map((d) =>
    String(d.icd_code ?? ''),
  );
  const payer = claim.payer_name ? String(claim.payer_name) : '';
  const coverage = payer
    ? queryOne(
        "SELECT member_id FROM patient_coverages WHERE patient_id = ? AND payer_name = ? AND active = 1 AND COALESCE(member_id, '') != ''",
        String(claim.patient_id),
        payer,
      )
    : undefined;
  const badDx = dx.filter((c) => !isValidIcd10(c));
  const zeroLines = lines.filter((l) => Number(l.amount) <= 0 || Number(l.units ?? 1) <= 0);
  const badCpt = lines.filter((l) => !CPT.test(String(l.cpt_code ?? '')));
  const dos = claim.service_time ? String(claim.service_time) : null;

  return [
    {
      id: 'payer',
      label: 'Insurance payer on the claim',
      passed: Boolean(payer) && payer !== 'Self Pay',
      detail: payer
        ? payer === 'Self Pay'
          ? 'Self-pay claims are billed to the patient, not submitted'
          : payer
        : 'No payer',
    },
    {
      id: 'member',
      label: 'Member ID on file for this payer',
      passed: Boolean(coverage),
      detail: coverage ? String(coverage.member_id) : `Add the patient's ${payer || 'insurance'} coverage first`,
    },
    {
      id: 'diagnosis',
      label: 'At least one diagnosis',
      passed: dx.length > 0,
      detail: dx.length > 0 ? dx.join(', ') : 'Add an ICD-10 code on the Diagnoses tab',
    },
    {
      id: 'icd',
      label: 'Diagnosis codes in ICD-10 format',
      passed: dx.length > 0 && badDx.length === 0,
      detail: badDx.length > 0 ? `Not ICD-10: ${badDx.join(', ')}` : undefined,
    },
    {
      id: 'lines',
      label: 'Every service line has a charge',
      passed: lines.length > 0 && zeroLines.length === 0,
      detail:
        lines.length === 0
          ? 'No service lines'
          : zeroLines.length > 0
            ? `${zeroLines.length} line${zeroLines.length === 1 ? '' : 's'} at $0`
            : undefined,
    },
    {
      id: 'cpt',
      label: 'Procedure codes in CPT format',
      passed: lines.length > 0 && badCpt.length === 0,
      detail: badCpt.length > 0 ? `Not CPT: ${badCpt.map((l) => l.cpt_code).join(', ')}` : undefined,
    },
    {
      id: 'dos',
      label: 'Date of service is not in the future',
      passed: Boolean(dos) && Date.parse(String(dos)) <= Date.now(),
      detail: dos ? undefined : 'Claim is not linked to a visit',
    },
  ];
}

export interface AgingBuckets {
  current: number;
  days31to60: number;
  days61to90: number;
  over90: number;
}

/**
 * Open patient balance by claim, aged from the date of service. Payments that
 * name a claim reduce that claim; payments that don't are applied oldest claim
 * first, the way a statement would apply them.
 */
export function patientLedger(patientId: string) {
  const claims = listClaims(
    `WHERE c.patient_id = ? AND c.status IN ('submitted','rejected','denied','paid')`,
    patientId,
  )
    .slice()
    .sort((a, b) => a.dateOfService.localeCompare(b.dateOfService));
  const unallocated = queryOne(
    'SELECT COALESCE(SUM(amount), 0) AS total FROM manual_payments WHERE patient_id = ? AND claim_id IS NULL',
    patientId,
  );
  let credit = Number(unallocated?.total ?? 0);
  const open = claims.map((c) => {
    let balance = c.balance;
    const applied = Math.min(balance, credit);
    balance = round2(balance - applied);
    credit = round2(credit - applied);
    return { claim: c, balance };
  });
  const aging: AgingBuckets = { current: 0, days31to60: 0, days61to90: 0, over90: 0 };
  for (const { claim, balance } of open) {
    if (balance <= 0) continue;
    const age = claim.ageDays ?? 0;
    if (age <= 30) aging.current += balance;
    else if (age <= 60) aging.days31to60 += balance;
    else if (age <= 90) aging.days61to90 += balance;
    else aging.over90 += balance;
  }
  const balance = round2(aging.current + aging.days31to60 + aging.days61to90 + aging.over90);
  return {
    balance,
    credit,
    aging: {
      current: round2(aging.current),
      days31to60: round2(aging.days31to60),
      days61to90: round2(aging.days61to90),
      over90: round2(aging.over90),
    },
    openClaims: open.filter((o) => o.balance > 0),
  };
}
