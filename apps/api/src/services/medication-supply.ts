/**
 * How long a dispensed quantity lasts, from the sig's frequency. As-needed
 * medications have no run-out date, so they return null, as does a frequency
 * this can't read: an unknown supply is better left blank than guessed.
 */
export function daysSupplyFor(quantity: number, frequency: string): number | null {
  const f = frequency.toLowerCase();
  // As-needed and single doses have no supply that runs out.
  if (/as needed|\bprn\b/.test(f) || f.trim() === 'once') return null;
  let perDay: number | null = null;
  if (/four times|\bqid\b|every 6 hours/.test(f)) perDay = 4;
  else if (/three times|\btid\b|every 8 hours/.test(f)) perDay = 3;
  else if (/twice|\bbid\b|every 12 hours/.test(f)) perDay = 2;
  else if (/once|daily|nightly|bedtime|every morning|every evening|\bqd\b|\bqhs\b/.test(f)) perDay = 1;
  if (!perDay || !Number.isFinite(quantity) || quantity < perDay) return null;
  return Math.floor(quantity / perDay);
}

/** The calendar day (YYYY-MM-DD) a supply ordered at `orderedAt` runs out, or undefined when unknown. */
export function runsOutOn(orderedAt: unknown, daysSupply: unknown): string | undefined {
  const days = Number(daysSupply);
  const start = Date.parse(String(orderedAt ?? ''));
  if (daysSupply == null || !Number.isFinite(days) || days <= 0 || Number.isNaN(start)) return undefined;
  return new Date(start + days * 86_400_000).toISOString().slice(0, 10);
}
