import { patientLedger } from './claims.js';

/**
 * What the patient owes: billed claims (not drafts) less insurance payments
 * posted from ERAs and less patient payments. The billing patients list, the
 * patient AR worklist and the patient portal all read this one number.
 */
export function computePatientBalance(patientId: string): number {
  return patientLedger(patientId).balance;
}
