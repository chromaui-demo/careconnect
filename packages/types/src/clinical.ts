/**
 * Shared clinical charting contracts: vital-sign definitions and plausible
 * ranges, structured allergies, the orderable lab and medication catalogs,
 * allergy matching for prescriptions, and the sign-off requirements. The API
 * validates with the same definitions the EHR uses to guide entry.
 */

export type VitalKey =
  | 'bloodPressureSystolic'
  | 'bloodPressureDiastolic'
  | 'heartRate'
  | 'respiratoryRate'
  | 'temperature'
  | 'oxygenSaturation'
  | 'weight'
  | 'height'
  | 'painScore';

export interface VitalDefinition {
  key: VitalKey;
  label: string;
  /** Short label for compact displays. */
  shortLabel: string;
  unit: string;
  /** Plausible physiological range; values outside it are rejected as entry errors. */
  min: number;
  max: number;
  /** Decimal places accepted. */
  decimals: number;
  /** Reference range; readings outside it are flagged for attention, not rejected. */
  normalLow?: number;
  normalHigh?: number;
  /** Readings beyond these are flagged critical. */
  criticalLow?: number;
  criticalHigh?: number;
}

export const VITAL_DEFINITIONS: readonly VitalDefinition[] = [
  {
    key: 'bloodPressureSystolic',
    label: 'Systolic blood pressure',
    shortLabel: 'Systolic',
    unit: 'mmHg',
    min: 50,
    max: 260,
    decimals: 0,
    normalLow: 90,
    normalHigh: 139,
    criticalLow: 80,
    criticalHigh: 180,
  },
  {
    key: 'bloodPressureDiastolic',
    label: 'Diastolic blood pressure',
    shortLabel: 'Diastolic',
    unit: 'mmHg',
    min: 20,
    max: 160,
    decimals: 0,
    normalLow: 60,
    normalHigh: 89,
    criticalLow: 40,
    criticalHigh: 120,
  },
  {
    key: 'heartRate',
    label: 'Heart rate',
    shortLabel: 'Heart rate',
    unit: 'bpm',
    min: 20,
    max: 250,
    decimals: 0,
    normalLow: 50,
    normalHigh: 100,
    criticalLow: 40,
    criticalHigh: 130,
  },
  {
    key: 'respiratoryRate',
    label: 'Respiratory rate',
    shortLabel: 'Resp. rate',
    unit: 'breaths/min',
    min: 4,
    max: 60,
    decimals: 0,
    normalLow: 12,
    normalHigh: 20,
    criticalLow: 8,
    criticalHigh: 30,
  },
  {
    key: 'temperature',
    label: 'Temperature',
    shortLabel: 'Temp',
    unit: '°F',
    min: 90,
    max: 110,
    decimals: 1,
    normalLow: 95,
    normalHigh: 100.3,
    criticalLow: 93,
    criticalHigh: 104,
  },
  {
    key: 'oxygenSaturation',
    label: 'Oxygen saturation (SpO2)',
    shortLabel: 'SpO2',
    unit: '%',
    min: 50,
    max: 100,
    decimals: 0,
    normalLow: 95,
    criticalLow: 90,
  },
  { key: 'weight', label: 'Weight', shortLabel: 'Weight', unit: 'lb', min: 1, max: 1000, decimals: 1 },
  { key: 'height', label: 'Height', shortLabel: 'Height', unit: 'in', min: 10, max: 100, decimals: 1 },
  {
    key: 'painScore',
    label: 'Pain score',
    shortLabel: 'Pain',
    unit: '/10',
    min: 0,
    max: 10,
    decimals: 0,
    normalHigh: 3,
    criticalHigh: 7,
  },
];

export type EncounterVitalValues = Partial<Record<VitalKey, number>>;

export interface EncounterVitals extends EncounterVitalValues {
  /** ISO timestamp of the last recording. */
  recordedAt?: string;
  recordedByName?: string;
}

export type VitalFlag = 'normal' | 'warning' | 'critical';

export function vitalDefinition(key: VitalKey): VitalDefinition {
  return VITAL_DEFINITIONS.find((d) => d.key === key)!;
}

export function flagVital(key: VitalKey, value: number): VitalFlag {
  const d = vitalDefinition(key);
  if ((d.criticalLow != null && value < d.criticalLow) || (d.criticalHigh != null && value >= d.criticalHigh))
    return 'critical';
  if ((d.normalLow != null && value < d.normalLow) || (d.normalHigh != null && value > d.normalHigh)) return 'warning';
  return 'normal';
}

/** Validates one vital reading. Returns an error message, or null when acceptable. */
export function validateVital(key: VitalKey, value: number): string | null {
  const d = vitalDefinition(key);
  if (!Number.isFinite(value)) return `${d.label} must be a number.`;
  if (value < d.min || value > d.max) return `${d.label} must be between ${d.min} and ${d.max} ${d.unit}.`;
  const factor = 10 ** d.decimals;
  if (Math.abs(Math.round(value * factor) - value * factor) > 1e-6)
    return d.decimals === 0 ? `${d.label} must be a whole number.` : `${d.label} allows ${d.decimals} decimal place.`;
  return null;
}

/** Validates a full set of readings, including cross-field rules. Keys are vital keys. */
export function validateVitals(values: EncounterVitalValues): Partial<Record<VitalKey, string>> {
  const errors: Partial<Record<VitalKey, string>> = {};
  for (const d of VITAL_DEFINITIONS) {
    const v = values[d.key];
    if (v == null) continue;
    const err = validateVital(d.key, v);
    if (err) errors[d.key] = err;
  }
  const sys = values.bloodPressureSystolic;
  const dia = values.bloodPressureDiastolic;
  if ((sys == null) !== (dia == null)) {
    const missing = sys == null ? 'bloodPressureSystolic' : 'bloodPressureDiastolic';
    errors[missing] ??= 'Enter both systolic and diastolic pressure.';
  } else if (sys != null && dia != null && !errors.bloodPressureSystolic && sys <= dia) {
    errors.bloodPressureSystolic = 'Systolic pressure must be higher than diastolic.';
  }
  return errors;
}

/** Body-mass index from pounds and inches, rounded to one decimal. */
export function bmiFromImperial(weightLb?: number, heightIn?: number): number | null {
  if (!weightLb || !heightIn) return null;
  return Math.round(((703 * weightLb) / (heightIn * heightIn)) * 10) / 10;
}

export type AllergySeverity = 'mild' | 'moderate' | 'severe' | 'unknown';

export const ALLERGY_SEVERITIES: readonly AllergySeverity[] = ['mild', 'moderate', 'severe', 'unknown'];

export interface AllergyEntry {
  substance: string;
  reaction?: string;
  severity?: AllergySeverity;
}

/** How an encounter's allergy list stands: recorded entries, no known drug allergies, or never documented. */
export type AllergyStatus = 'recorded' | 'nkda' | 'unrecorded';

export interface LabTestDefinition {
  code: string;
  name: string;
  /** Other names clinicians type when searching. */
  aliases: string[];
  specimen: string;
}

export const LAB_TEST_CATALOG: readonly LabTestDefinition[] = [
  { code: 'CBC', name: 'CBC with differential', aliases: ['complete blood count', 'cbc'], specimen: 'Blood' },
  { code: 'CMP', name: 'Comprehensive metabolic panel', aliases: ['cmp', 'chem 14'], specimen: 'Blood' },
  { code: 'BMP', name: 'Basic metabolic panel', aliases: ['bmp', 'chem 7'], specimen: 'Blood' },
  { code: 'LIPID', name: 'Lipid panel', aliases: ['cholesterol', 'lipids'], specimen: 'Blood' },
  { code: 'A1C', name: 'Hemoglobin A1c', aliases: ['hba1c', 'a1c', 'glycated hemoglobin'], specimen: 'Blood' },
  { code: 'TSH', name: 'TSH', aliases: ['thyroid stimulating hormone', 'thyroid'], specimen: 'Blood' },
  { code: 'UA', name: 'Urinalysis', aliases: ['ua', 'urine dipstick'], specimen: 'Urine' },
  { code: 'UCX', name: 'Urine culture', aliases: ['urine cx'], specimen: 'Urine' },
  {
    code: 'STREP',
    name: 'Rapid strep A antigen',
    aliases: ['strep', 'rapid strep', 'group a strep'],
    specimen: 'Throat swab',
  },
  { code: 'THROATCX', name: 'Throat culture', aliases: ['strep culture'], specimen: 'Throat swab' },
  { code: 'FLU', name: 'Influenza A/B antigen', aliases: ['flu', 'influenza'], specimen: 'Nasal swab' },
  { code: 'COVID', name: 'SARS-CoV-2 PCR', aliases: ['covid', 'coronavirus', 'covid-19'], specimen: 'Nasal swab' },
  { code: 'MONO', name: 'Mononucleosis screen', aliases: ['monospot', 'mono', 'ebv'], specimen: 'Blood' },
  { code: 'CRP', name: 'C-reactive protein', aliases: ['crp'], specimen: 'Blood' },
  { code: 'ESR', name: 'Erythrocyte sedimentation rate', aliases: ['esr', 'sed rate'], specimen: 'Blood' },
  { code: 'PTINR', name: 'PT/INR', aliases: ['prothrombin time', 'inr', 'coagulation'], specimen: 'Blood' },
  { code: 'HCG', name: 'hCG, urine qualitative', aliases: ['pregnancy test', 'hcg', 'upt'], specimen: 'Urine' },
  { code: 'VITD', name: 'Vitamin D, 25-hydroxy', aliases: ['vitamin d', '25-oh'], specimen: 'Blood' },
  { code: 'B12', name: 'Vitamin B12', aliases: ['b12', 'cobalamin'], specimen: 'Blood' },
  { code: 'FERRITIN', name: 'Ferritin', aliases: ['iron stores'], specimen: 'Blood' },
  { code: 'LIPASE', name: 'Lipase', aliases: ['pancreas'], specimen: 'Blood' },
  { code: 'GLUCOSE', name: 'Glucose, fasting', aliases: ['blood sugar', 'fbg'], specimen: 'Blood' },
];

export interface MedicationDefinition {
  name: string;
  /** Common strengths, e.g. "500 mg". The first is the default. */
  strengths: string[];
  form: string;
  route: string;
  /** Drug classes and cross-reactive groups used for allergy matching. */
  classes: string[];
}

export const MEDICATION_ROUTES: readonly string[] = [
  'By mouth',
  'Inhaled',
  'Intranasal',
  'Topical',
  'Subcutaneous',
  'Intramuscular',
  'Ophthalmic',
  'Otic',
  'Rectal',
];

export const MEDICATION_FREQUENCIES: readonly string[] = [
  'Once daily',
  'Twice daily',
  'Three times daily',
  'Four times daily',
  'Every 4 hours as needed',
  'Every 6 hours as needed',
  'Every 8 hours',
  'Every 12 hours',
  'At bedtime',
  'Once',
];

export const MEDICATION_CATALOG: readonly MedicationDefinition[] = [
  {
    name: 'Amoxicillin',
    strengths: ['500 mg', '875 mg', '250 mg'],
    form: 'capsule',
    route: 'By mouth',
    classes: ['penicillin', 'beta-lactam', 'antibiotic'],
  },
  {
    name: 'Amoxicillin-clavulanate',
    strengths: ['875-125 mg', '500-125 mg'],
    form: 'tablet',
    route: 'By mouth',
    classes: ['penicillin', 'beta-lactam', 'antibiotic'],
  },
  {
    name: 'Penicillin V potassium',
    strengths: ['500 mg', '250 mg'],
    form: 'tablet',
    route: 'By mouth',
    classes: ['penicillin', 'beta-lactam', 'antibiotic'],
  },
  {
    name: 'Cephalexin',
    strengths: ['500 mg', '250 mg'],
    form: 'capsule',
    route: 'By mouth',
    classes: ['cephalosporin', 'beta-lactam', 'antibiotic'],
  },
  {
    name: 'Azithromycin',
    strengths: ['250 mg', '500 mg'],
    form: 'tablet',
    route: 'By mouth',
    classes: ['macrolide', 'antibiotic'],
  },
  {
    name: 'Doxycycline hyclate',
    strengths: ['100 mg'],
    form: 'capsule',
    route: 'By mouth',
    classes: ['tetracycline', 'antibiotic'],
  },
  {
    name: 'Ciprofloxacin',
    strengths: ['500 mg', '250 mg'],
    form: 'tablet',
    route: 'By mouth',
    classes: ['fluoroquinolone', 'antibiotic'],
  },
  {
    name: 'Sulfamethoxazole-trimethoprim',
    strengths: ['800-160 mg'],
    form: 'tablet',
    route: 'By mouth',
    classes: ['sulfonamide', 'sulfa', 'antibiotic'],
  },
  { name: 'Nitrofurantoin', strengths: ['100 mg'], form: 'capsule', route: 'By mouth', classes: ['antibiotic'] },
  { name: 'Oseltamivir', strengths: ['75 mg'], form: 'capsule', route: 'By mouth', classes: ['antiviral'] },
  {
    name: 'Ibuprofen',
    strengths: ['600 mg', '400 mg', '800 mg'],
    form: 'tablet',
    route: 'By mouth',
    classes: ['nsaid'],
  },
  { name: 'Naproxen', strengths: ['500 mg', '250 mg'], form: 'tablet', route: 'By mouth', classes: ['nsaid'] },
  { name: 'Acetaminophen', strengths: ['500 mg', '325 mg'], form: 'tablet', route: 'By mouth', classes: ['analgesic'] },
  {
    name: 'Benzonatate',
    strengths: ['100 mg', '200 mg'],
    form: 'capsule',
    route: 'By mouth',
    classes: ['antitussive'],
  },
  { name: 'Cetirizine', strengths: ['10 mg'], form: 'tablet', route: 'By mouth', classes: ['antihistamine'] },
  {
    name: 'Fluticasone propionate nasal',
    strengths: ['50 mcg/spray'],
    form: 'spray',
    route: 'Intranasal',
    classes: ['corticosteroid'],
  },
  {
    name: 'Albuterol HFA',
    strengths: ['90 mcg/actuation'],
    form: 'inhaler',
    route: 'Inhaled',
    classes: ['bronchodilator'],
  },
  {
    name: 'Prednisone',
    strengths: ['20 mg', '10 mg', '5 mg'],
    form: 'tablet',
    route: 'By mouth',
    classes: ['corticosteroid'],
  },
  { name: 'Ondansetron ODT', strengths: ['4 mg', '8 mg'], form: 'tablet', route: 'By mouth', classes: ['antiemetic'] },
  {
    name: 'Omeprazole',
    strengths: ['20 mg', '40 mg'],
    form: 'capsule',
    route: 'By mouth',
    classes: ['proton pump inhibitor'],
  },
  {
    name: 'Lisinopril',
    strengths: ['10 mg', '5 mg', '20 mg'],
    form: 'tablet',
    route: 'By mouth',
    classes: ['ace inhibitor'],
  },
  {
    name: 'Losartan',
    strengths: ['50 mg', '25 mg', '100 mg'],
    form: 'tablet',
    route: 'By mouth',
    classes: ['angiotensin receptor blocker'],
  },
  {
    name: 'Amlodipine',
    strengths: ['5 mg', '10 mg'],
    form: 'tablet',
    route: 'By mouth',
    classes: ['calcium channel blocker'],
  },
  {
    name: 'Metformin',
    strengths: ['500 mg', '850 mg', '1000 mg'],
    form: 'tablet',
    route: 'By mouth',
    classes: ['biguanide'],
  },
  {
    name: 'Atorvastatin',
    strengths: ['20 mg', '10 mg', '40 mg'],
    form: 'tablet',
    route: 'By mouth',
    classes: ['statin'],
  },
  {
    name: 'Levothyroxine',
    strengths: ['50 mcg', '25 mcg', '100 mcg'],
    form: 'tablet',
    route: 'By mouth',
    classes: ['thyroid hormone'],
  },
  { name: 'Sertraline', strengths: ['50 mg', '25 mg', '100 mg'], form: 'tablet', route: 'By mouth', classes: ['ssri'] },
  {
    name: 'Mupirocin 2% ointment',
    strengths: ['22 g tube'],
    form: 'ointment',
    route: 'Topical',
    classes: ['antibiotic'],
  },
];

/** Words that describe an allergy rather than name the allergen. */
const ALLERGY_FILLER = new Set(['drug', 'drugs', 'allergy', 'allergies', 'antibiotic', 'antibiotics', 'class', 'meds']);

function allergenTerms(substance: string): string[] {
  return substance
    .toLowerCase()
    .split(/[^a-z0-9-]+/)
    .map((t) => t.replace(/s$/, ''))
    .filter((t) => t.length >= 3 && !ALLERGY_FILLER.has(t) && !ALLERGY_FILLER.has(`${t}s`));
}

export interface AllergyConflict {
  allergy: AllergyEntry;
  /** Why it matched, e.g. "Amoxicillin is a penicillin". */
  reason: string;
}

/**
 * Finds recorded allergies that match a medication by name or drug class
 * ("Penicillin" matches Amoxicillin; "Sulfa drugs" matches
 * sulfamethoxazole-trimethoprim).
 */
export function findAllergyConflicts(medication: string, allergies: readonly AllergyEntry[]): AllergyConflict[] {
  const med = medication.trim().toLowerCase();
  if (!med) return [];
  const def = MEDICATION_CATALOG.find((m) => m.name.toLowerCase() === med);
  const conflicts: AllergyConflict[] = [];
  for (const allergy of allergies) {
    const terms = allergenTerms(allergy.substance);
    if (terms.length === 0) continue;
    const nameHit = terms.find((t) => med.includes(t));
    if (nameHit) {
      conflicts.push({ allergy, reason: `${medication} matches the recorded allergy to ${allergy.substance}.` });
      continue;
    }
    const classHit = def?.classes.find((c) => terms.some((t) => c.includes(t) || t.includes(c)));
    if (classHit) {
      conflicts.push({ allergy, reason: `${def!.name} is in the ${classHit} class.` });
    }
  }
  return conflicts;
}

/** Composes a readable prescription instruction from structured fields. */
export function formatPrescriptionSig(rx: {
  dose: string;
  route: string;
  frequency: string;
  quantity: number;
  refills: number;
}): string {
  const refills = rx.refills === 1 ? '1 refill' : `${rx.refills} refills`;
  return `${rx.dose} ${rx.route.toLowerCase()} ${rx.frequency.toLowerCase()} · Qty ${rx.quantity} · ${refills}`;
}

export interface PrescriptionInput {
  medication: string;
  dose: string;
  route: string;
  frequency: string;
  quantity: number;
  refills: number;
  pharmacy?: string;
  /** Set when the prescriber reviewed an allergy warning and is sending anyway. */
  allergyOverride?: boolean;
}

/** A requirement that blocks signing, keyed so the UI can link to the section that fixes it. */
export interface SignRequirement {
  section: 'hpi' | 'assessment' | 'allergies';
  message: string;
}

/** The minimum a note needs before it can be signed. */
export function missingSignRequirements(note: {
  chiefComplaint?: string | null;
  hpi?: string | null;
  assessment?: string | null;
  plan?: string | null;
  allergyStatus?: AllergyStatus;
}): SignRequirement[] {
  const blank = (v?: string | null) => !v || !v.trim();
  const missing: SignRequirement[] = [];
  if (blank(note.chiefComplaint) && blank(note.hpi))
    missing.push({ section: 'hpi', message: 'Add a chief complaint or history of present illness.' });
  if (blank(note.assessment)) missing.push({ section: 'assessment', message: 'Add an assessment.' });
  if (blank(note.plan)) missing.push({ section: 'assessment', message: 'Add a plan.' });
  if (note.allergyStatus === 'unrecorded')
    missing.push({ section: 'allergies', message: 'Record allergies or mark no known drug allergies.' });
  return missing;
}
