import { execute, queryAll, queryOne } from '../db/helpers.js';

const PREFIX = 'CC-';

/** Medical record numbers read "CC-000123": a clinic prefix and a zero-padded sequence. */
export function formatMrn(sequence: number): string {
  return `${PREFIX}${String(sequence).padStart(6, '0')}`;
}

function highestSequence(): number {
  const row = queryOne(
    `SELECT MAX(CAST(SUBSTR(mrn, ${PREFIX.length + 1}) AS INTEGER)) AS n FROM patients WHERE mrn LIKE '${PREFIX}%'`,
  );
  return Number(row?.n ?? 0);
}

/** The MRN for the next patient to be registered. Call inside the same synchronous request as the INSERT. */
export function nextPatientMrn(): string {
  return formatMrn(highestSequence() + 1);
}

/**
 * Gives every patient without an MRN the next number, oldest record first, so
 * a fresh seed always produces the same MRNs (CC-000001 for the first patient).
 */
export function backfillPatientMrns(): number {
  const missing = queryAll('SELECT id FROM patients WHERE mrn IS NULL ORDER BY created_at, rowid');
  let next = highestSequence();
  for (const row of missing) {
    next += 1;
    execute('UPDATE patients SET mrn = ? WHERE id = ?', formatMrn(next), String(row.id));
  }
  return missing.length;
}
