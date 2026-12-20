/**
 * Adult reference intervals for the analytes CareConnect receives from outside
 * labs. A result is flagged only when its unit matches the interval's unit, so a
 * value reported in an unexpected unit is never silently called normal.
 */
export interface ReferenceInterval {
  low?: number;
  high?: number;
  unit: string;
}

const REFERENCE_INTERVALS: Record<string, ReferenceInterval> = {
  hba1c: { low: 4.0, high: 5.6, unit: '%' },
  tsh: { low: 0.4, high: 4.0, unit: 'mIU/L' },
  'lipid panel': { high: 5.2, unit: 'mmol/L' },
  'vitamin d': { low: 30, high: 100, unit: 'ng/mL' },
  psa: { high: 4.0, unit: 'ng/mL' },
};

export function referenceIntervalFor(testName: string): ReferenceInterval | undefined {
  return REFERENCE_INTERVALS[testName.trim().toLowerCase()];
}

export function formatReferenceInterval(ref: ReferenceInterval | undefined): string | null {
  if (!ref) return null;
  if (ref.low !== undefined && ref.high !== undefined) return `${ref.low}–${ref.high} ${ref.unit}`;
  if (ref.high !== undefined) return `< ${ref.high} ${ref.unit}`;
  if (ref.low !== undefined) return `> ${ref.low} ${ref.unit}`;
  return null;
}

export type ResultFlag = 'H' | 'L' | 'N' | null;

/** H/L/N against the reference interval, or null when it can't be judged (no interval, non-numeric, unit mismatch). */
export function flagResult(testName: string, value: unknown, unit: unknown): ResultFlag {
  const ref = referenceIntervalFor(testName);
  const n = Number(value);
  if (!ref || value === null || value === undefined || Number.isNaN(n)) return null;
  if (String(unit ?? '').trim() !== ref.unit) return null;
  if (ref.high !== undefined && n > ref.high) return 'H';
  if (ref.low !== undefined && n < ref.low) return 'L';
  return 'N';
}

/**
 * The unit an outside lab reports for each test. Earlier demo data stored "%"
 * for every test; this corrects those rows to the unit the lab actually sends.
 */
export function expectedUnitFor(testName: string): string | undefined {
  return referenceIntervalFor(testName)?.unit;
}
