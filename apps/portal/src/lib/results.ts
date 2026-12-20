import type { PortalLabResult } from '@careconnect/api-client';

/** Where a value sits against its reference range. */
export type RangeStanding = 'in' | 'above' | 'below' | 'outside';

/**
 * In or out of range. The lab's abnormal flag decides; the limits only say which side. A value
 * flagged abnormal without readable limits is "outside".
 */
export function rangeStanding(
  r: Pick<PortalLabResult, 'abnormal' | 'resultValue' | 'referenceLow' | 'referenceHigh'>,
): RangeStanding {
  if (!r.abnormal) return 'in';
  const v = Number(r.resultValue);
  if (Number.isFinite(v) && r.referenceHigh !== undefined && v > r.referenceHigh) return 'above';
  if (Number.isFinite(v) && r.referenceLow !== undefined && v < r.referenceLow) return 'below';
  return 'outside';
}

export const STANDING_LABEL: Record<RangeStanding, string> = {
  in: 'In range',
  above: 'Above range',
  below: 'Below range',
  outside: 'Outside range',
};

/** "Under 130 mg/dL", "4–5.6 %", "Over 40 mg/dL", or undefined without limits. */
export function rangeText(
  r: Pick<PortalLabResult, 'referenceLow' | 'referenceHigh' | 'resultUnit'>,
): string | undefined {
  const u = r.resultUnit ? ` ${r.resultUnit}` : '';
  const { referenceLow: lo, referenceHigh: hi } = r;
  if (lo !== undefined && hi !== undefined) return `${lo}–${hi}${u}`;
  if (hi !== undefined) return `Under ${hi}${u}`;
  if (lo !== undefined) return `Over ${lo}${u}`;
  return undefined;
}

export interface RangeScale {
  /** Start and end of the in-range band, as percentages of the bar. */
  bandFrom: number;
  bandTo: number;
  /** The value's position, as a percentage of the bar. */
  at: number;
}

/**
 * Lays a value and its range out on a bar: the range takes the middle of the bar (or runs from
 * zero for an upper limit only) with room either side, widened when the value falls outside.
 */
export function rangeScale(
  r: Pick<PortalLabResult, 'resultValue' | 'referenceLow' | 'referenceHigh'>,
): RangeScale | undefined {
  const v = Number(r.resultValue);
  const { referenceLow: lo, referenceHigh: hi } = r;
  if (!Number.isFinite(v) || (lo === undefined && hi === undefined)) return undefined;
  let min: number;
  let max: number;
  if (lo !== undefined && hi !== undefined) {
    const span = hi - lo || Math.abs(hi) || 1;
    min = Math.min(lo - span * 0.6, v - span * 0.15);
    max = Math.max(hi + span * 0.6, v + span * 0.15);
  } else if (hi !== undefined) {
    min = 0;
    max = Math.max(hi * 1.4, v * 1.12);
  } else {
    min = 0;
    max = Math.max(lo! * 2, v * 1.12);
  }
  min = Math.max(0, min);
  const pct = (x: number) => Math.min(100, Math.max(0, ((x - min) / (max - min)) * 100));
  return {
    bandFrom: lo !== undefined ? pct(lo) : 0,
    bandTo: hi !== undefined ? pct(hi) : 100,
    at: Math.min(97, Math.max(3, pct(v))),
  };
}

/** "Lipid panel" → "lipid panel" for use mid-sentence; acronyms ("TSH", "CBC …") stay as they are. */
export function testInSentence(name: string): string {
  return /^[A-Z][a-z]/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name;
}

/** "142 mg/dL"; "—" when there is no value. */
export function valueWithUnit(r: Pick<PortalLabResult, 'resultValue' | 'resultUnit'>): string {
  if (r.resultValue == null || r.resultValue === '') return '—';
  return r.resultUnit ? `${r.resultValue} ${r.resultUnit}` : r.resultValue;
}
