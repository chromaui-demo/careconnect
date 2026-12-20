import type { PortalMedication } from '@careconnect/api-client';

const key = (m: Pick<PortalMedication, 'medication' | 'dosage'>) =>
  `${m.medication}|${m.dosage ?? ''}`.toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * One row per prescription. The API returns a medication once per eRx order, and the demo seed
 * re-prescribes the same drugs at every encounter, so a patient can get the same "Lisinopril 10mg
 * daily" six times with six ids. Rows are collapsed by id, then by name and dosage, keeping the
 * newest order (its status and pharmacy are the current ones).
 */
export function uniqueMedications(meds: PortalMedication[]): PortalMedication[] {
  const newestFirst = [...meds].sort((a, b) => (Date.parse(b.orderedAt) || 0) - (Date.parse(a.orderedAt) || 0));
  const ids = new Set<string>();
  const keys = new Set<string>();
  const out: PortalMedication[] = [];
  for (const m of newestFirst) {
    const k = key(m);
    if (ids.has(m.id) || keys.has(k)) continue;
    ids.add(m.id);
    keys.add(k);
    out.push(m);
  }
  return out;
}

/** What a prescription's dosage line says, split for display. */
export interface DosageParts {
  /** "10 mg", "250/50 mcg"; empty when the line has no strength. */
  strength: string;
  /** How to take it, sentence case: "By mouth, once daily". */
  sig: string;
  /** Refills left on the prescription, when the line says. */
  refillsLeft?: number;
}

const ROUTES: Record<string, string> = {
  oral: 'By mouth',
  nasal: 'In the nose',
  inhaled: 'Inhaled',
  topical: 'On the skin',
  ophthalmic: 'In the eye',
  sublingual: 'Under the tongue',
};

/**
 * Splits an eRx dosage line such as "10 mg oral once daily · Qty 30 · 2 refills" into its
 * strength, the instructions and the refills left. Anything it can't read stays in the sig.
 */
export function dosageParts(dosage: string | undefined): DosageParts {
  const [head = '', ...rest] = (dosage ?? '').split('·').map((s) => s.trim());
  const m = head.match(/^([\d.,/]+\s*(?:mg|mcg|g|ml|units?|iu|%)(?:\/[\d.]*\s*(?:ml|g|actuation|spray))?)\b\s*(.*)$/i);
  const strength = m ? m[1] : '';
  let sig = (m ? m[2] : head).trim();
  const [first, ...words] = sig.split(/\s+/);
  const route = first ? ROUTES[first.toLowerCase()] : undefined;
  if (route) sig = words.length ? `${route}, ${words.join(' ')}` : route;
  else if (sig) sig = sig.charAt(0).toUpperCase() + sig.slice(1);
  const refills = rest.map((r) => r.match(/^(\d+)\s+refills?$/i)).find(Boolean);
  return { strength, sig, refillsLeft: refills ? Number(refills[1]) : undefined };
}

/** Prescriptions the patient is still taking; anything else is listed under past medications. */
export function isCurrentMedication(m: Pick<PortalMedication, 'status'>): boolean {
  return ['active', 'pending', 'filled', 'sent', 'approved'].includes(m.status.toLowerCase());
}

/**
 * The refill request that speaks for a medication's current supply: the newest request for it
 * (by name) made on or after the order it would renew. Older requests were answered by that order.
 */
export function currentRefill<R extends { medication: string; requestedAt: string }>(
  m: Pick<PortalMedication, 'medication' | 'orderedAt'>,
  refills: R[],
): R | undefined {
  const since = Date.parse(m.orderedAt) || 0;
  return refills
    .filter((r) => r.medication.toLowerCase() === m.medication.toLowerCase() && Date.parse(r.requestedAt) >= since)
    .sort((a, b) => Date.parse(b.requestedAt) - Date.parse(a.requestedAt))[0];
}
