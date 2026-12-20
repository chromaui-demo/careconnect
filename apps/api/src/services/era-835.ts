/**
 * Reads the parts of an X12 835 remittance the ERA worklist needs: payer,
 * check number and total (BPR/TRN/N1*PR), and per claim (CLP) the claim
 * reference, status, amount paid, patient (NM1*QC) and first adjustment (CAS).
 */
export interface ParsedEraClaim {
  claimRef: string;
  statusCode: string;
  charged: number;
  paid: number;
  patientName: string;
  adjustmentCode: string | null;
  adjustmentReason: string | null;
}

export interface ParsedEra {
  payerName: string;
  checkNumber: string | null;
  totalPaid: number;
  claims: ParsedEraClaim[];
}

const CARC_REASONS: Record<string, string> = {
  '1': 'Deductible amount',
  '2': 'Coinsurance amount',
  '3': 'Co-payment amount',
  '16': 'Claim lacks information needed for adjudication',
  '29': 'Time limit for filing has expired',
  '45': 'Charge exceeds the payer fee schedule (contractual adjustment)',
  '50': 'Not deemed a medical necessity by the payer',
  '96': 'Non-covered charge',
  '197': 'Precertification or authorization absent',
};

export function parseEra835(content: string): { ok: true; era: ParsedEra } | { ok: false; error: string } {
  const text = content.trim();
  if (!text) return { ok: false, error: 'Paste or choose an 835 file first.' };
  if (!text.startsWith('ISA'))
    return { ok: false, error: 'This is not an X12 file: it must start with an ISA segment.' };
  // ISA is fixed width: the element separator is character 4, the segment terminator follows ISA16.
  const elementSep = text[3];
  const segmentSep = text.length > 105 && !/[A-Z0-9]/i.test(text[105]) ? text[105] : '~';
  const segments = text
    .split(segmentSep)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => s.split(elementSep));
  if (!segments.some((s) => s[0] === 'ST' && s[1] === '835')) {
    return { ok: false, error: 'This X12 file is not a remittance: no ST*835 transaction set was found.' };
  }
  const bpr = segments.find((s) => s[0] === 'BPR');
  if (!bpr || Number.isNaN(Number(bpr[2]))) {
    return { ok: false, error: 'The remittance has no BPR payment amount.' };
  }
  const trn = segments.find((s) => s[0] === 'TRN');
  const payer = segments.find((s) => s[0] === 'N1' && s[1] === 'PR');
  if (!payer?.[2]) return { ok: false, error: 'The remittance has no N1*PR payer name.' };

  const claims: ParsedEraClaim[] = [];
  let current: ParsedEraClaim | null = null;
  for (const seg of segments) {
    if (seg[0] === 'CLP') {
      current = {
        claimRef: seg[1] ?? '',
        statusCode: seg[2] ?? '',
        charged: Number(seg[3] ?? 0),
        paid: Number(seg[4] ?? 0),
        patientName: '',
        adjustmentCode: null,
        adjustmentReason: null,
      };
      claims.push(current);
    } else if (current && seg[0] === 'NM1' && seg[1] === 'QC') {
      current.patientName = [seg[4], seg[3]]
        .filter(Boolean)
        .map((n) => n.charAt(0) + n.slice(1).toLowerCase())
        .join(' ');
    } else if (current && seg[0] === 'CAS' && !current.adjustmentCode) {
      current.adjustmentCode = `${seg[1]}-${seg[2]}`;
      current.adjustmentReason = CARC_REASONS[seg[2] ?? ''] ?? null;
    }
  }
  if (claims.length === 0) return { ok: false, error: 'The remittance has no CLP claim payment lines.' };
  const bad = claims.find((c) => !c.claimRef || Number.isNaN(c.paid));
  if (bad) return { ok: false, error: 'A CLP line is missing its claim number or paid amount.' };

  return {
    ok: true,
    era: {
      payerName: payer[2],
      checkNumber: trn?.[2] || null,
      totalPaid: Number(bpr[2]),
      claims,
    },
  };
}
