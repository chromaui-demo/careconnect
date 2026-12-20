/**
 * The fictional organisations and clinicians in CareConnect demo data. Every
 * name here is invented: never use a real payer, lab, pharmacy or vendor.
 * Seed code and the routes' defaults both read from this one list.
 */

export const PAYERS = {
  lakeshore: 'Lakeshore Health Plan',
  prairie: 'Prairie Mutual Health',
  keystone: 'Keystone Benefit Plan',
  summit: 'Summit Care Alliance',
} as const;

export const PAYER_IDS: Record<string, string> = {
  [PAYERS.lakeshore]: 'LKSHP',
  [PAYERS.prairie]: 'PRMHL',
  [PAYERS.keystone]: 'KYSTN',
  [PAYERS.summit]: 'SMTCA',
};

export const REFERENCE_LABS = ['Northfield Reference Lab', 'Cedar Valley Diagnostics'] as const;

export const PHARMACIES = {
  riverbend: 'Riverbend Pharmacy',
  westgate: 'Westgate Pharmacy',
  mapleMain: 'Maple & Main Pharmacy',
  harborview: 'Harborview Pharmacy',
} as const;

/** Provider accounts, looked up by login so adding a clinician never reshuffles assignments. */
export const PROVIDERS = {
  chen: 'dr.chen@se-tools.net', // Dr. Maya Chen, family medicine
  okafor: 'dr.torres@se-tools.net', // Dr. Samuel Okafor, cardiology (login kept from the earlier seed)
  raman: 'dr.raman@se-tools.net', // Dr. Priya Raman, endocrinology
} as const;

export const CLINIC_ADDRESS = '2400 Kestrel Park Drive, Springfield, IL 62704';
export const URGENT_CARE_ADDRESS = '4850 Meadowlark Parkway, Springfield, IL 62711';
