import { v4 as uuid } from 'uuid';
import { formatPrescriptionSig, type AllergyEntry } from '@careconnect/types';
import { execute, queryAll, queryOne } from './helpers.js';
import { assignPaperworkToAppointment } from '../services/paperwork.js';
import { PAYERS, PHARMACIES, PROVIDERS, REFERENCE_LABS } from './demo-directory.js';
import { daysSupplyFor } from '../services/medication-supply.js';

/**
 * Synthetic history for the patients seed.ts creates. Every name, address,
 * phone number, payer, pharmacy and lab here is invented. Dates are relative
 * to the moment the database is seeded, so a fresh seed always reads as
 * "recent". Each `ensure*` helper is idempotent: the API runs this on every
 * start, so a second run must find what the first one wrote.
 */

const HISTORY_DAYS = 90;

/**
 * How many patients seed.ts creates. They are the first rows in `patients` by
 * created_at, and only they get demo history: a patient registered later is
 * real data and must not gain invented visits, claims or labs on restart.
 */
export const SEEDED_PATIENT_COUNT = 12;

type Rx = {
  medication: string;
  dose: string;
  route: string;
  frequency: string;
  quantity: number;
  refills: number;
  /** Days one fill lasts, when the quantity isn't a count of doses (inhalers, sprays). */
  daysSupply?: number;
};

type Vitals = {
  sys: number;
  dia: number;
  hr: number;
  temp: number;
  rr: number;
  spo2: number;
  weight: number;
  height: number;
};

export interface PatientProfile {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'female' | 'male';
  phone: string;
  address: { line: string; city: string; state: string; zip: string };
  providerEmail: string;
  payerName: string;
  memberId: string;
  groupNumber: string;
  pharmacy: string;
  medications: Rx[];
  allergies: AllergyEntry[];
  /** Ongoing condition, as a patient would name a visit about it ("Blood pressure follow-up"). */
  theme: string;
  problem: { icd: string; description: string };
  /** Acute reasons: the urgent visit 38 days ago, the cancelled visit 12 days ago, today's visit. */
  acute: [string, string, string];
  vitals: Vitals;
  totalCholesterol: number;
  themeLab?: { test: string; value: string; unit: string; abnormal: boolean };
}

const SPRINGFIELD = { city: 'Springfield', state: 'IL' };

function rx(
  medication: string,
  dose: string,
  frequency: string,
  quantity: number,
  refills: number,
  route = 'Oral',
  daysSupply?: number,
): Rx {
  return { medication, dose, route, frequency, quantity, refills, daysSupply };
}

/** Days a fill lasts: explicit for devices, from quantity and frequency otherwise, null for as-needed. */
function supplyDays(m: Rx): number | null {
  if (/as needed/i.test(m.frequency)) return null;
  return m.daysSupply ?? daysSupplyFor(m.quantity, m.frequency);
}

/** The first two are the portal accounts in README.md: keep their names, which form their logins. */
export const PATIENT_PROFILES: PatientProfile[] = [
  {
    firstName: 'Alice',
    lastName: 'Smith',
    dateOfBirth: '1971-04-12',
    gender: 'female',
    phone: '(217) 555-0110',
    address: { line: '2148 Larkspur Lane', ...SPRINGFIELD, zip: '62704' },
    providerEmail: PROVIDERS.chen,
    payerName: PAYERS.lakeshore,
    memberId: 'LHP482139071',
    groupNumber: 'G-204418',
    pharmacy: PHARMACIES.riverbend,
    medications: [
      rx('Lisinopril', '10 mg', 'Once daily', 30, 2),
      rx('Fluticasone nasal spray', '50 mcg', 'Two sprays each nostril once daily', 2, 1, 'Nasal', 60),
    ],
    allergies: [{ substance: 'Penicillin', reaction: 'Hives', severity: 'moderate' }],
    theme: 'Blood pressure',
    problem: { icd: 'I10', description: 'Essential (primary) hypertension' },
    acute: ['Sinus congestion and cough', 'Ankle sprain', 'Seasonal allergies'],
    vitals: { sys: 134, dia: 84, hr: 74, temp: 98.4, rr: 14, spo2: 98, weight: 162, height: 65 },
    totalCholesterol: 224,
  },
  {
    firstName: 'Bob',
    lastName: 'Johnson',
    dateOfBirth: '1967-08-23',
    gender: 'male',
    phone: '(217) 555-0111',
    address: { line: '917 Ridgewood Court', ...SPRINGFIELD, zip: '62702' },
    providerEmail: PROVIDERS.okafor,
    payerName: PAYERS.prairie,
    memberId: 'PMH730518264',
    groupNumber: 'G-118230',
    pharmacy: PHARMACIES.westgate,
    medications: [
      rx('Atorvastatin', '20 mg', 'Nightly', 90, 3),
      rx('Omeprazole', '20 mg', 'Once daily before breakfast', 90, 1),
    ],
    allergies: [{ substance: 'Sulfa drugs', reaction: 'Rash', severity: 'mild' }],
    theme: 'Cholesterol',
    problem: { icd: 'E78.5', description: 'Hyperlipidemia, unspecified' },
    acute: ['Lower back strain', 'Sore throat', 'Heartburn'],
    vitals: { sys: 128, dia: 82, hr: 68, temp: 98.1, rr: 16, spo2: 97, weight: 198, height: 71 },
    totalCholesterol: 212,
  },
  {
    firstName: 'Rosa',
    lastName: 'Delgado',
    dateOfBirth: '1958-11-03',
    gender: 'female',
    phone: '(217) 555-0112',
    address: { line: '4410 Prairie Wind Drive', ...SPRINGFIELD, zip: '62711' },
    providerEmail: PROVIDERS.raman,
    payerName: PAYERS.keystone,
    memberId: 'KBP205847316',
    groupNumber: 'G-330915',
    pharmacy: PHARMACIES.mapleMain,
    medications: [
      rx('Metformin', '500 mg', 'Twice daily with meals', 180, 3),
      rx('Empagliflozin', '10 mg', 'Once daily', 90, 3),
    ],
    allergies: [],
    theme: 'Diabetes',
    problem: { icd: 'E11.9', description: 'Type 2 diabetes mellitus without complications' },
    acute: ['Urinary symptoms', 'Foot pain', 'Cough and congestion'],
    vitals: { sys: 132, dia: 78, hr: 80, temp: 98.6, rr: 16, spo2: 97, weight: 176, height: 62 },
    totalCholesterol: 198,
    themeLab: { test: 'Hemoglobin A1c', value: '7.4', unit: '%', abnormal: true },
  },
  {
    firstName: 'Daniel',
    lastName: 'Kim',
    dateOfBirth: '1986-02-17',
    gender: 'male',
    phone: '(217) 555-0113',
    address: { line: '63 Birchwood Terrace', ...SPRINGFIELD, zip: '62703' },
    providerEmail: PROVIDERS.chen,
    payerName: PAYERS.summit,
    memberId: 'SCA916402758',
    groupNumber: 'G-472061',
    pharmacy: PHARMACIES.harborview,
    medications: [
      rx('Albuterol HFA', '90 mcg', 'Two puffs every 4 hours as needed', 1, 2, 'Inhaled'),
      rx('Fluticasone-salmeterol', '250/50 mcg', 'One puff twice daily', 1, 5, 'Inhaled', 30),
    ],
    allergies: [{ substance: 'Peanuts', reaction: 'Anaphylaxis', severity: 'severe' }],
    theme: 'Asthma',
    problem: { icd: 'J45.40', description: 'Moderate persistent asthma, uncomplicated' },
    acute: ['Wheezing after a cold', 'Wrist pain', 'Sore throat and fever'],
    vitals: { sys: 118, dia: 74, hr: 76, temp: 98.2, rr: 18, spo2: 96, weight: 172, height: 69 },
    totalCholesterol: 176,
  },
  {
    firstName: 'Aisha',
    lastName: 'Mohammed',
    dateOfBirth: '1993-06-29',
    gender: 'female',
    phone: '(217) 555-0114',
    address: { line: '1205 Willowbrook Avenue', ...SPRINGFIELD, zip: '62704' },
    providerEmail: PROVIDERS.chen,
    payerName: PAYERS.lakeshore,
    memberId: 'LHP573920184',
    groupNumber: 'G-204418',
    pharmacy: PHARMACIES.riverbend,
    medications: [
      rx('Sumatriptan', '50 mg', 'As needed for migraine', 9, 2),
      rx('Propranolol', '40 mg', 'Twice daily', 60, 5),
    ],
    allergies: [{ substance: 'Codeine', reaction: 'Nausea', severity: 'mild' }],
    theme: 'Migraine',
    problem: { icd: 'G43.909', description: 'Migraine, unspecified, not intractable, without status migrainosus' },
    acute: ['Migraine with nausea', 'Pink eye', 'Sinus pressure'],
    vitals: { sys: 112, dia: 70, hr: 70, temp: 98.3, rr: 14, spo2: 99, weight: 138, height: 66 },
    totalCholesterol: 168,
  },
  {
    firstName: 'Thomas',
    lastName: 'Brennan',
    dateOfBirth: '1949-09-14',
    gender: 'male',
    phone: '(217) 555-0115',
    address: { line: '388 Old Quarry Road', ...SPRINGFIELD, zip: '62707' },
    providerEmail: PROVIDERS.okafor,
    payerName: PAYERS.prairie,
    memberId: 'PMH618273504',
    groupNumber: 'G-118230',
    pharmacy: PHARMACIES.westgate,
    medications: [
      rx('Apixaban', '5 mg', 'Twice daily', 180, 3),
      rx('Metoprolol succinate', '50 mg', 'Once daily', 90, 3),
    ],
    allergies: [{ substance: 'Lisinopril', reaction: 'Angioedema', severity: 'severe' }],
    theme: 'Heart rhythm',
    problem: { icd: 'I48.91', description: 'Unspecified atrial fibrillation' },
    acute: ['Shortness of breath on exertion', 'Dizziness when standing', 'Leg swelling'],
    vitals: { sys: 126, dia: 76, hr: 66, temp: 97.9, rr: 16, spo2: 96, weight: 184, height: 70 },
    totalCholesterol: 182,
    themeLab: { test: 'Basic metabolic panel', value: '1.1', unit: 'mg/dL', abnormal: false },
  },
  {
    firstName: 'Grace',
    lastName: 'Nakamura',
    dateOfBirth: '1980-01-22',
    gender: 'female',
    phone: '(217) 555-0116',
    address: { line: '2730 Cedar Hollow Lane', ...SPRINGFIELD, zip: '62711' },
    providerEmail: PROVIDERS.raman,
    payerName: PAYERS.keystone,
    memberId: 'KBP340918275',
    groupNumber: 'G-330915',
    pharmacy: PHARMACIES.mapleMain,
    medications: [rx('Levothyroxine', '75 mcg', 'Once daily before breakfast', 90, 3)],
    allergies: [],
    theme: 'Thyroid',
    problem: { icd: 'E03.9', description: 'Hypothyroidism, unspecified' },
    acute: ['Fatigue', 'Sore throat', 'Rash on forearm'],
    vitals: { sys: 116, dia: 72, hr: 64, temp: 97.8, rr: 14, spo2: 99, weight: 131, height: 63 },
    totalCholesterol: 189,
    themeLab: { test: 'TSH', value: '3.1', unit: 'mIU/L', abnormal: false },
  },
  {
    firstName: 'Luis',
    lastName: 'Herrera',
    dateOfBirth: '1962-05-08',
    gender: 'male',
    phone: '(217) 555-0117',
    address: { line: '5106 Kingfisher Lane', ...SPRINGFIELD, zip: '62712' },
    providerEmail: PROVIDERS.okafor,
    payerName: PAYERS.summit,
    memberId: 'SCA582047319',
    groupNumber: 'G-472061',
    pharmacy: PHARMACIES.harborview,
    medications: [rx('Amlodipine', '5 mg', 'Once daily', 90, 3), rx('Rosuvastatin', '10 mg', 'Once daily', 90, 3)],
    allergies: [],
    theme: 'Blood pressure',
    problem: { icd: 'I10', description: 'Essential (primary) hypertension' },
    acute: ['Chest wall pain after lifting', 'Gout flare', 'Cough'],
    vitals: { sys: 136, dia: 86, hr: 72, temp: 98.0, rr: 16, spo2: 97, weight: 205, height: 68 },
    totalCholesterol: 231,
  },
  {
    firstName: 'Fatima',
    lastName: 'Haddad',
    dateOfBirth: '1989-12-02',
    gender: 'female',
    phone: '(217) 555-0118',
    address: { line: '840 Juniper Street', ...SPRINGFIELD, zip: '62702' },
    providerEmail: PROVIDERS.chen,
    payerName: PAYERS.lakeshore,
    memberId: 'LHP691405283',
    groupNumber: 'G-204418',
    pharmacy: PHARMACIES.riverbend,
    medications: [rx('Sertraline', '50 mg', 'Once daily', 90, 3)],
    allergies: [{ substance: 'Latex', reaction: 'Rash', severity: 'mild' }],
    theme: 'Anxiety',
    problem: { icd: 'F41.1', description: 'Generalized anxiety disorder' },
    acute: ['Trouble sleeping', 'Ear pain', 'Stomach upset'],
    vitals: { sys: 114, dia: 72, hr: 82, temp: 98.5, rr: 16, spo2: 99, weight: 145, height: 64 },
    totalCholesterol: 172,
  },
  {
    firstName: 'Ethan',
    lastName: 'Brooks',
    dateOfBirth: '2001-03-15',
    gender: 'male',
    phone: '(217) 555-0119',
    address: { line: '1517 Fox Run Drive', ...SPRINGFIELD, zip: '62703' },
    providerEmail: PROVIDERS.chen,
    payerName: PAYERS.prairie,
    memberId: 'PMH409162837',
    groupNumber: 'G-118230',
    pharmacy: PHARMACIES.westgate,
    medications: [rx('Omeprazole', '20 mg', 'Once daily before breakfast', 90, 1)],
    allergies: [],
    theme: 'Reflux',
    problem: { icd: 'K21.9', description: 'Gastro-esophageal reflux disease without esophagitis' },
    acute: ['Sprained ankle', 'Sore throat', 'Upper abdominal pain'],
    vitals: { sys: 120, dia: 76, hr: 68, temp: 98.4, rr: 14, spo2: 99, weight: 176, height: 72 },
    totalCholesterol: 158,
  },
  {
    firstName: 'Nkechi',
    lastName: 'Adeyemi',
    dateOfBirth: '1974-10-19',
    gender: 'female',
    phone: '(217) 555-0120',
    address: { line: '3321 Hawthorne Bend', ...SPRINGFIELD, zip: '62704' },
    providerEmail: PROVIDERS.raman,
    payerName: PAYERS.keystone,
    memberId: 'KBP127493058',
    groupNumber: 'G-330915',
    pharmacy: PHARMACIES.mapleMain,
    medications: [
      rx('Metformin', '1000 mg', 'Twice daily with meals', 180, 3),
      rx('Losartan', '50 mg', 'Once daily', 90, 3),
    ],
    allergies: [{ substance: 'Sulfa drugs', reaction: 'Hives', severity: 'moderate' }],
    theme: 'Diabetes',
    problem: { icd: 'E11.65', description: 'Type 2 diabetes mellitus with hyperglycemia' },
    acute: ['Blurred vision', 'Knee pain', 'Cough and congestion'],
    vitals: { sys: 138, dia: 84, hr: 78, temp: 98.6, rr: 16, spo2: 98, weight: 189, height: 65 },
    totalCholesterol: 207,
    themeLab: { test: 'Hemoglobin A1c', value: '8.1', unit: '%', abnormal: true },
  },
  {
    firstName: 'Harold',
    lastName: 'Jensen',
    dateOfBirth: '1943-07-04',
    gender: 'male',
    phone: '(217) 555-0121',
    address: { line: '96 Lantern Hill Road', ...SPRINGFIELD, zip: '62707' },
    providerEmail: PROVIDERS.okafor,
    payerName: PAYERS.summit,
    memberId: 'SCA803615924',
    groupNumber: 'G-472061',
    pharmacy: PHARMACIES.harborview,
    medications: [
      rx('Clopidogrel', '75 mg', 'Once daily', 90, 3),
      rx('Atorvastatin', '40 mg', 'Nightly', 90, 3),
      rx('Metoprolol tartrate', '25 mg', 'Twice daily', 180, 3),
    ],
    allergies: [],
    theme: 'Heart health',
    problem: {
      icd: 'I25.10',
      description: 'Atherosclerotic heart disease of native coronary artery without angina pectoris',
    },
    acute: ['Chest tightness with exertion', 'Fall at home', 'Cough'],
    vitals: { sys: 130, dia: 74, hr: 60, temp: 97.7, rr: 16, spo2: 95, weight: 172, height: 69 },
    totalCholesterol: 164,
  },
];

type VisitTag =
  | 'hist-88d-physical'
  | 'hist-72d-virtual'
  | 'hist-55d-followup'
  | 'hist-38d-urgent'
  | 'hist-21d-followup'
  | 'hist-12d-cancelled'
  | 'current-in-office'
  | 'current-upcoming-virtual'
  | 'current-upcoming-inperson';

type TimelineVisit = {
  tag: VisitTag;
  daysAgo: number;
  status: 'completed' | 'cancelled' | 'prebooked' | 'in-office';
  serviceMode?: 'in-person' | 'virtual';
  visitType: string;
  signed?: boolean;
  clinical?: boolean;
  claimStatus?: 'submitted' | 'draft';
  withPayment?: boolean;
};

/**
 * The 90-day pattern every seeded patient follows. The tag is internal: the
 * visit is stored under the reason `visitReason` gives it, which is also how
 * a restart finds it again.
 */
const PATIENT_TIMELINE: TimelineVisit[] = [
  {
    tag: 'hist-88d-physical',
    daysAgo: 88,
    status: 'completed',
    visitType: 'Annual Physical',
    signed: true,
    clinical: true,
    claimStatus: 'submitted',
  },
  {
    tag: 'hist-72d-virtual',
    daysAgo: 72,
    status: 'completed',
    serviceMode: 'virtual',
    visitType: 'Virtual Visit',
    signed: true,
    clinical: true,
    claimStatus: 'submitted',
    withPayment: true,
  },
  {
    tag: 'hist-55d-followup',
    daysAgo: 55,
    status: 'completed',
    visitType: 'Follow-up',
    signed: true,
    clinical: true,
    claimStatus: 'submitted',
    withPayment: true,
  },
  {
    tag: 'hist-38d-urgent',
    daysAgo: 38,
    status: 'completed',
    visitType: 'Urgent Care',
    signed: true,
    clinical: true,
    claimStatus: 'submitted',
  },
  {
    tag: 'hist-21d-followup',
    daysAgo: 21,
    status: 'completed',
    visitType: 'Follow-up',
    signed: true,
    clinical: true,
    claimStatus: 'submitted',
    withPayment: true,
  },
  { tag: 'hist-12d-cancelled', daysAgo: 12, status: 'cancelled', visitType: 'Follow-up' },
  {
    tag: 'current-in-office',
    daysAgo: 0,
    status: 'in-office',
    visitType: 'Urgent Care',
    clinical: true,
    claimStatus: 'draft',
  },
  {
    tag: 'current-upcoming-virtual',
    daysAgo: -5,
    status: 'prebooked',
    serviceMode: 'virtual',
    visitType: 'Virtual Visit',
  },
  { tag: 'current-upcoming-inperson', daysAgo: -16, status: 'prebooked', visitType: 'Follow-up' },
];

/** The reason a patient's timeline visit is booked under. Unique per patient: it is the visit's idempotency key. */
export function visitReason(profile: Pick<PatientProfile, 'theme' | 'acute'>, tag: string): string {
  switch (tag) {
    case 'hist-88d-physical':
      return 'Annual physical';
    case 'hist-72d-virtual':
      return `${profile.theme} telehealth check-in`;
    case 'hist-55d-followup':
      return `${profile.theme} follow-up`;
    case 'hist-38d-urgent':
      return profile.acute[0];
    case 'hist-21d-followup':
      return 'Lab results review';
    case 'hist-12d-cancelled':
      return profile.acute[1];
    case 'current-in-office':
      return profile.acute[2];
    case 'current-upcoming-virtual':
      return 'Medication review';
    case 'current-upcoming-inperson':
      return `${profile.theme} recheck`;
    default:
      return 'Office visit';
  }
}

/**
 * Reasons for visits that an older seed stored as "[demo] <tag>" on a patient
 * whose name no longer matches the profile at that position. Neutral wording,
 * so it suits whatever history that patient already has.
 */
export const LEGACY_VISIT_REASONS: Record<string, string> = {
  'hist-88d-physical': 'Annual physical',
  'hist-72d-virtual': 'Telehealth check-in',
  'hist-55d-followup': 'Chronic care follow-up',
  'hist-38d-urgent': 'Cough and congestion',
  'hist-21d-followup': 'Lab results review',
  'hist-12d-cancelled': 'Knee pain',
  'current-in-office': 'Sore throat',
  'current-upcoming-virtual': 'Medication review',
  'current-upcoming-inperson': 'Three-month follow-up',
};

export const TIMELINE_TAGS = PATIENT_TIMELINE.map((v) => v.tag);

type MessageSpec = {
  daysAgo: number;
  /** Defaults to the patient's primary care clinician. */
  providerEmail?: string;
  subject: string;
  providerMessage: string;
  /** The patient's reply the next day. Without one the thread is waiting on the patient and stays unread. */
  patientMessage?: string;
};

const BOB_MESSAGES: MessageSpec[] = [
  {
    daysAgo: 79,
    subject: 'Cholesterol update',
    providerMessage: 'Bob, your lipid panel improved since your last visit. Continue atorvastatin 20 mg nightly.',
    patientMessage: 'Great news. Any side effects I should watch for?',
  },
  {
    daysAgo: 44,
    subject: 'Appointment reminder',
    providerMessage: 'Reminder: your video follow-up is scheduled for next week. You can join from the portal.',
    patientMessage: 'Confirmed. I will join from the portal link.',
  },
  {
    daysAgo: 9,
    subject: 'Medication question',
    providerMessage:
      'Bob, keep taking atorvastatin at bedtime, with or without food. We will recheck your cholesterol in three months.',
    patientMessage: 'Sounds good, thank you.',
  },
];

/** Threads for any other seeded patient with a portal account. Subjects are their idempotency keys. */
export const GENERIC_MESSAGES: MessageSpec[] = [
  {
    daysAgo: 68,
    subject: 'Your visit summary is ready',
    providerMessage:
      'Your after-visit summary is in the Documents section of the portal. Reply here with any questions.',
    patientMessage: 'Received. Thank you.',
  },
  {
    daysAgo: 41,
    subject: 'Prescription sent to your pharmacy',
    providerMessage: 'Your prescription renewal has been sent to your pharmacy and should be ready tomorrow.',
    patientMessage: 'Received. Thank you.',
  },
  {
    daysAgo: 11,
    subject: 'Your lab results are available',
    providerMessage: 'Your recent lab results are available in the portal. Everything looks stable; no changes needed.',
    patientMessage: 'Received. Thank you.',
  },
];

/** Older generic thread subjects and provider messages, for the migration that rewrites existing databases. */
export const LEGACY_GENERIC_MESSAGES = [68, 41, 11].map((daysAgo, i) => ({
  oldSubject: `Visit follow-up — ${daysAgo}d ago`,
  oldBody: `Please review your visit summary from ${daysAgo} days ago.`,
  subject: GENERIC_MESSAGES[i].subject,
  body: GENERIC_MESSAGES[i].providerMessage,
}));

export const DOCUMENT_TITLES = {
  physical: 'After-visit summary — Annual physical',
  followUp: 'After-visit summary — Follow-up visit',
  labReview: 'After-visit summary — Lab results review',
};

export const STAFF_TASKS = [
  {
    title: 'Post Lakeshore Health Plan remittance',
    description: 'Post the 835 remittance and work any unmatched lines.',
    daysAgo: 86,
    status: 'completed',
    priority: 'normal',
  },
  {
    title: 'Verify eligibility for new patients',
    description: 'Run eligibility checks for next week’s new-patient visits.',
    daysAgo: 58,
    status: 'completed',
    priority: 'normal',
  },
  {
    title: 'Chase unsigned encounter notes',
    description: 'Remind clinicians about encounters left unsigned for more than 72 hours.',
    daysAgo: 43,
    status: 'completed',
    priority: 'high',
  },
  {
    title: 'Prior authorization follow-up — lumbar MRI',
    description: 'Call the payer for a decision on the pending prior authorization.',
    daysAgo: 29,
    status: 'completed',
    priority: 'high',
  },
  {
    title: 'Review unsigned encounter',
    description: 'An encounter from yesterday is still unsigned.',
    daysAgo: 3,
    status: 'open',
    priority: 'high',
  },
  {
    title: 'Verify insurance eligibility',
    description: 'Check coverage for tomorrow’s scheduled visits.',
    daysAgo: 1,
    status: 'open',
    priority: 'normal',
  },
];

/** One completed inbox task per clinician, keyed by login so a clinician added later gets their own. */
export const PROVIDER_TASKS = [
  { email: PROVIDERS.chen, title: 'Review abnormal lab results', daysAgo: HISTORY_DAYS, legacyDays: 90 },
  { email: PROVIDERS.okafor, title: 'Complete open chart notes', daysAgo: HISTORY_DAYS - 20, legacyDays: 70 },
  { email: PROVIDERS.raman, title: 'Co-sign refill requests', daysAgo: HISTORY_DAYS - 40, legacyDays: null },
];

export const FAX_NUMBERS = {
  referralOutbound: '(217) 555-0188',
  inbound: ['(217) 555-0191', '(217) 555-0192', '(217) 555-0193'],
};

export const ERA_BATCHES = [
  { daysAgo: 84, payer: PAYERS.lakeshore, check: 'CHK-88421', total: 2450 },
  { daysAgo: 56, payer: PAYERS.prairie, check: 'CHK-90102', total: 1820 },
  { daysAgo: 28, payer: PAYERS.lakeshore, check: 'CHK-91555', total: 3100 },
];

function isoDaysFromNow(daysAgo: number, hour = 10, minute = 0): string {
  const d = new Date(Date.now() - daysAgo * 86400000);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function providerId(email: string): string | null {
  const row = queryOne("SELECT id FROM users WHERE email = ? AND role = 'Provider'", email);
  return row?.id ? String(row.id) : null;
}

function locationId(name: 'Main Clinic' | 'Urgent Care West'): string | null {
  const row = queryOne('SELECT id FROM locations WHERE name = ?', name) ?? queryOne('SELECT id FROM locations LIMIT 1');
  return row?.id ? String(row.id) : null;
}

function getStaffId(): string | null {
  const row = queryOne("SELECT id FROM users WHERE role = 'Staff' LIMIT 1");
  return row?.id ? String(row.id) : null;
}

function medicationLine(m: Rx): string {
  return `${m.medication} ${m.dose} ${m.frequency.toLowerCase()}`;
}

function vitalsFor(profile: PatientProfile, step: number, overrides: Partial<Vitals> = {}) {
  const v = { ...profile.vitals, ...overrides };
  const wobble = [0, 2, -2, 3, -1, 1, -3][step % 7];
  return {
    temperature: overrides.temp ?? Math.round((v.temp + (step % 3) * 0.1) * 10) / 10,
    bloodPressureSystolic: overrides.sys ?? v.sys + wobble,
    bloodPressureDiastolic: overrides.dia ?? v.dia + Math.round(wobble / 2),
    heartRate: overrides.hr ?? v.hr + wobble,
    respiratoryRate: v.rr,
    oxygenSaturation: v.spo2,
    weight: overrides.weight ?? Math.round((v.weight + wobble * 0.4) * 10) / 10,
    height: v.height,
  };
}

function ensureCoverage(patientId: string, profile: PatientProfile) {
  if (
    queryOne('SELECT id FROM patient_coverages WHERE patient_id = ? AND payer_name = ?', patientId, profile.payerName)
  )
    return;
  execute(
    'INSERT INTO patient_coverages (id, patient_id, payer_name, member_id, group_number, rank) VALUES (?, ?, ?, ?, ?, ?)',
    uuid(),
    patientId,
    profile.payerName,
    profile.memberId,
    profile.groupNumber,
    1,
  );
}

function findAppointment(patientId: string, reason: string): Record<string, unknown> | undefined {
  return queryOne(
    'SELECT * FROM appointments WHERE patient_id = ? AND reason_for_visit = ? LIMIT 1',
    patientId,
    reason,
  );
}

function ensureAppointment(
  patientId: string,
  reason: string,
  opts: {
    status: string;
    serviceMode: string;
    scheduled: string;
    providerEmail: string;
    location: 'Main Clinic' | 'Urgent Care West';
    visitType: string;
    withCheckIn?: boolean;
  },
): string {
  const existing = findAppointment(patientId, reason);
  if (existing) return String(existing.id);

  const apptId = uuid();
  const checkIn = opts.withCheckIn ? new Date(new Date(opts.scheduled).getTime() - 15 * 60 * 1000).toISOString() : null;

  execute(
    `INSERT INTO appointments (id, patient_id, status, service_mode, reason_for_visit, scheduled_time, check_in_time, location_id, provider_id, visit_type)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    apptId,
    patientId,
    opts.status,
    opts.serviceMode,
    reason,
    opts.scheduled,
    checkIn,
    locationId(opts.location),
    providerId(opts.providerEmail),
    opts.visitType,
  );
  assignPaperworkToAppointment(apptId);
  return apptId;
}

function ensureEncounter(
  appointmentId: string,
  patientId: string,
  opts: {
    status: string;
    signedAt?: string | null;
    signedByEmail?: string;
    vitals: Record<string, number>;
    allergies: AllergyEntry[];
    medications: string[];
    hpi: string;
    assessment: string;
    plan: string;
  },
): string {
  const existing = queryOne('SELECT id FROM encounters WHERE appointment_id = ?', appointmentId);
  if (existing) return String(existing.id);

  const encId = uuid();
  const appt = queryOne('SELECT reason_for_visit FROM appointments WHERE id = ?', appointmentId);

  execute(
    `INSERT INTO encounters (id, appointment_id, patient_id, status, chief_complaint, vitals_json, allergies_json, medications_json, hpi, assessment, plan, signed_at, signed_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    encId,
    appointmentId,
    patientId,
    opts.status,
    appt?.reason_for_visit != null ? String(appt.reason_for_visit) : null,
    JSON.stringify(opts.vitals),
    JSON.stringify({ nkda: opts.allergies.length === 0, entries: opts.allergies }),
    JSON.stringify(opts.medications),
    opts.hpi,
    opts.assessment,
    opts.plan,
    opts.signedAt ?? null,
    opts.signedAt && opts.signedByEmail ? providerId(opts.signedByEmail) : null,
  );
  return encId;
}

function ensureTelemedSession(appointmentId: string, ended: boolean) {
  if (queryOne('SELECT id FROM telemed_sessions WHERE appointment_id = ?', appointmentId)) return;
  execute(
    'INSERT INTO telemed_sessions (id, appointment_id, status, room_id) VALUES (?, ?, ?, ?)',
    uuid(),
    appointmentId,
    ended ? 'ended' : 'waiting',
    `room-${appointmentId.slice(0, 8)}`,
  );
}

/** Prescriptions are per patient, not per visit: a medication appears once on the patient's list. */
function ensurePrescription(patientId: string, encId: string, m: Rx, pharmacy: string, orderedAt: string) {
  const existing = queryOne(
    `SELECT e.id FROM erx_orders e JOIN encounters enc ON enc.id = e.encounter_id
     WHERE enc.patient_id = ? AND e.medication = ? LIMIT 1`,
    patientId,
    m.medication,
  );
  if (existing) return;
  execute(
    'INSERT INTO erx_orders (id, encounter_id, medication, dosage, status, pharmacy, ordered_at, days_supply) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    uuid(),
    encId,
    m.medication,
    formatPrescriptionSig(m),
    'active',
    pharmacy,
    orderedAt,
    supplyDays(m),
  );
}

/** Adult reference limits for the seeded tests, in the units the seed writes. */
const CBC_WBC_RANGE = { low: 4.0, high: 11.0 };
const CBC_PLATELET_RANGE = { low: 150, high: 400 };
const THEME_LAB_RANGES: Record<string, { low?: number; high?: number }> = {
  'Hemoglobin A1c': { low: 4.0, high: 5.6 },
  'Basic metabolic panel': { low: 0.6, high: 1.2 },
  TSH: { low: 0.4, high: 4.0 },
};

function ensureLab(
  encId: string,
  test: string,
  orderedAt: string,
  resultedAt: string,
  results: Array<{ value: string; unit: string; abnormal: boolean; low?: number; high?: number }>,
) {
  if (queryOne('SELECT id FROM lab_orders WHERE encounter_id = ? AND test_name = ?', encId, test)) return;
  const orderId = uuid();
  execute(
    'INSERT INTO lab_orders (id, encounter_id, test_name, status, ordered_at) VALUES (?, ?, ?, ?, ?)',
    orderId,
    encId,
    test,
    'completed',
    orderedAt,
  );
  for (const r of results) {
    execute(
      'INSERT INTO lab_results (id, lab_order_id, result_value, result_unit, abnormal, resulted_at, reference_low, reference_high) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      uuid(),
      orderId,
      r.value,
      r.unit,
      r.abnormal ? 1 : 0,
      resultedAt,
      r.low ?? null,
      r.high ?? null,
    );
  }
}

function ensureVisitOrders(
  patientId: string,
  encId: string,
  profile: PatientProfile,
  index: number,
  visit: TimelineVisit,
) {
  const orderedAt = isoDaysFromNow(visit.daysAgo, 9);
  const resultedAt = isoDaysFromNow(visit.daysAgo - 2, 14);

  if (visit.tag === 'hist-88d-physical') {
    ensureLab(encId, 'CBC with differential', orderedAt, resultedAt, [
      { value: (5.8 + (index % 5) * 0.4).toFixed(1), unit: 'K/uL', abnormal: false, ...CBC_WBC_RANGE },
      { value: String(228 + index * 9), unit: 'K/uL', abnormal: false, ...CBC_PLATELET_RANGE },
    ]);
    // Total cholesterol: desirable under 200 mg/dL.
    ensureLab(encId, 'Lipid panel', orderedAt, resultedAt, [
      {
        value: String(profile.totalCholesterol),
        unit: 'mg/dL',
        abnormal: profile.totalCholesterol >= 200,
        high: 200,
      },
    ]);
    if (!queryOne('SELECT id FROM external_lab_orders WHERE encounter_id = ?', encId)) {
      execute(
        'INSERT INTO external_lab_orders (id, encounter_id, test_name, lab_name, status, ordered_at) VALUES (?, ?, ?, ?, ?, ?)',
        uuid(),
        encId,
        'Comprehensive metabolic panel',
        REFERENCE_LABS[index % REFERENCE_LABS.length],
        'completed',
        orderedAt,
      );
    }
  }

  if (visit.tag === 'hist-55d-followup' && profile.themeLab) {
    const lab = profile.themeLab;
    ensureLab(encId, lab.test, orderedAt, resultedAt, [
      { value: lab.value, unit: lab.unit, abnormal: lab.abnormal, ...THEME_LAB_RANGES[lab.test] },
    ]);
  }

  if (visit.tag === 'hist-38d-urgent') {
    const reason = profile.acute[0].toLowerCase();
    if (/throat|fever/.test(reason) && !queryOne('SELECT id FROM inhouse_lab_orders WHERE encounter_id = ?', encId)) {
      execute(
        'INSERT INTO inhouse_lab_orders (id, encounter_id, test_name, status, result_value, result_unit, ordered_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        uuid(),
        encId,
        'Rapid strep A antigen',
        'completed',
        'Negative',
        '',
        orderedAt,
      );
    }
    if (
      /cough|breath|chest|wheez/.test(reason) &&
      !queryOne('SELECT id FROM radiology_orders WHERE encounter_id = ?', encId)
    ) {
      execute(
        'INSERT INTO radiology_orders (id, encounter_id, study_name, modality, status, result_summary, ordered_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        uuid(),
        encId,
        'Chest X-ray, 2 views',
        'XR',
        'completed',
        'No acute cardiopulmonary process.',
        orderedAt,
      );
    }
  }

  if (visit.tag === 'hist-21d-followup') {
    for (const m of profile.medications) ensurePrescription(patientId, encId, m, profile.pharmacy, orderedAt);
    if (!queryOne('SELECT id FROM ai_scribe_sessions WHERE encounter_id = ?', encId)) {
      execute(
        `INSERT INTO ai_scribe_sessions (id, encounter_id, transcript, generated_hpi, generated_assessment, generated_plan, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        uuid(),
        encId,
        `${profile.firstName} reports feeling well overall and taking medications as prescribed. Denies chest pain or shortness of breath.`,
        `Follow-up to review recent labs for ${profile.problem.description.toLowerCase()}.`,
        `${profile.problem.description} — stable on current regimen.`,
        'Continue current medications. Renew prescriptions. Recheck in three months.',
        'applied',
      );
    }
  }
}

function ensurePatientDocument(patientId: string, title: string, daysAgo: number, category = 'clinical') {
  if (queryOne('SELECT id FROM patient_documents WHERE patient_id = ? AND title = ?', patientId, title)) return;
  execute(
    'INSERT INTO patient_documents (id, patient_id, title, category, file_name, uploaded_at) VALUES (?, ?, ?, ?, ?, ?)',
    uuid(),
    patientId,
    title,
    category,
    `${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}.pdf`,
    isoDaysFromNow(daysAgo, 8),
  );
}

function ensureFaxOutbound(patientId: string, subject: string, daysAgo: number) {
  if (queryOne('SELECT id FROM fax_outbound WHERE patient_id = ? AND subject = ?', patientId, subject)) return;
  execute(
    'INSERT INTO fax_outbound (id, patient_id, recipient_fax, subject, status, pages, sent_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    uuid(),
    patientId,
    FAX_NUMBERS.referralOutbound,
    subject,
    'delivered',
    2,
    isoDaysFromNow(daysAgo, 15),
  );
}

export const PATIENT_TASK_DESCRIPTION = 'Follow up from the patient chart.';

function ensurePatientTask(
  patientId: string,
  title: string,
  daysAgo: number,
  status: string,
  description = PATIENT_TASK_DESCRIPTION,
) {
  if (queryOne('SELECT id FROM tasks WHERE patient_id = ? AND title = ?', patientId, title)) return;
  execute(
    'INSERT INTO tasks (id, title, description, status, priority, assignee_id, patient_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    uuid(),
    title,
    description,
    status,
    'normal',
    getStaffId(),
    patientId,
    isoDaysFromNow(daysAgo, 8),
  );
}

function ensureMessageThread(patientId: string, providerEmail: string, msg: MessageSpec) {
  if (queryOne('SELECT id FROM message_threads WHERE patient_id = ? AND subject = ?', patientId, msg.subject)) return;
  const threadId = uuid();
  const sentAt = isoDaysFromNow(msg.daysAgo, 10);
  const replyAt = msg.patientMessage ? isoDaysFromNow(msg.daysAgo - 1, 14) : null;
  execute(
    'INSERT INTO message_threads (id, patient_id, provider_id, subject, status, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    threadId,
    patientId,
    providerId(providerEmail),
    msg.subject,
    msg.daysAgo <= 14 ? 'open' : 'closed',
    replyAt ?? sentAt,
  );
  // A patient who replied has read the message they replied to.
  execute(
    'INSERT INTO messages (id, thread_id, sender_role, body, created_at, read_at) VALUES (?, ?, ?, ?, ?, ?)',
    uuid(),
    threadId,
    'provider',
    msg.providerMessage,
    sentAt,
    replyAt ? isoDaysFromNow(msg.daysAgo - 1, 13) : null,
  );
  if (msg.patientMessage && replyAt) {
    execute(
      'INSERT INTO messages (id, thread_id, sender_role, body, created_at) VALUES (?, ?, ?, ?, ?)',
      uuid(),
      threadId,
      'patient',
      msg.patientMessage,
      replyAt,
    );
  }
}

function ensureRefill(
  patientId: string,
  profile: PatientProfile,
  m: Rx,
  status: string,
  daysAgo: number,
  notes: string,
) {
  const existing = queryOne(
    'SELECT id FROM refill_requests WHERE patient_id = ? AND medication = ? AND status = ? AND notes = ?',
    patientId,
    m.medication,
    status,
    notes,
  );
  if (existing) return;
  execute(
    'INSERT INTO refill_requests (id, patient_id, medication, dosage, pharmacy, status, notes, requested_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    uuid(),
    patientId,
    m.medication,
    formatPrescriptionSig(m),
    profile.pharmacy,
    status,
    notes,
    isoDaysFromNow(daysAgo, 11),
  );
}

function ensurePortalWorkflows(patientId: string, profile: PatientProfile) {
  const messages = profile.firstName === 'Bob' && profile.lastName === 'Johnson' ? BOB_MESSAGES : GENERIC_MESSAGES;
  for (const msg of messages) ensureMessageThread(patientId, profile.providerEmail, msg);

  const [first, second = first] = profile.medications;
  ensureRefill(patientId, profile, second, 'approved', 78, 'Approved — 90-day supply');
  ensureRefill(patientId, profile, first, 'approved', 52, 'Approved by care team');
  ensureRefill(patientId, profile, second, 'approved', 28, 'Approved — auto refill');
  ensureRefill(patientId, profile, first, 'pending', 4, 'Running low — need 90-day supply');
}

type ClaimLine = { cpt: string; description: string; amount: number };

const OFFICE_VISIT: ClaimLine = {
  cpt: '99213',
  description: 'Office visit, established patient, low complexity',
  amount: 125,
};
const OFFICE_VISIT_MODERATE: ClaimLine = {
  cpt: '99214',
  description: 'Office visit, established patient, moderate complexity',
  amount: 185,
};
const PREVENTIVE_VISIT: ClaimLine = {
  cpt: '99396',
  description: 'Preventive visit, established patient, 40–64',
  amount: 245,
};
const CBC_LINE: ClaimLine = { cpt: '85025', description: 'CBC with differential', amount: 35 };
const LIPID_LINE: ClaimLine = { cpt: '80061', description: 'Lipid panel', amount: 48 };
const HBA1C_LINE: ClaimLine = { cpt: '83036', description: 'Hemoglobin A1C', amount: 30 };

function ensureClaim(
  patientId: string,
  encounterId: string,
  profile: PatientProfile,
  status: string,
  daysAgo: number,
  lines: ClaimLine[],
): string {
  const existing = queryOne(
    'SELECT id FROM claims WHERE patient_id = ? AND encounter_id = ? LIMIT 1',
    patientId,
    encounterId,
  );
  if (existing) return String(existing.id);

  const billed = status !== 'draft';
  const claimId = uuid();
  execute(
    'INSERT INTO claims (id, encounter_id, patient_id, status, payer_name, total_amount, submitted_at, ar_stage, claim_type, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    claimId,
    encounterId,
    patientId,
    status,
    profile.payerName,
    lines.reduce((sum, l) => sum + l.amount, 0),
    billed ? isoDaysFromNow(daysAgo - 1, 16) : null,
    billed ? 'patient' : 'insurance',
    'professional',
    isoDaysFromNow(daysAgo, 12),
  );
  for (const line of lines) {
    execute(
      'INSERT INTO claim_line_items (id, claim_id, cpt_code, description, amount) VALUES (?, ?, ?, ?, ?)',
      uuid(),
      claimId,
      line.cpt,
      line.description,
      line.amount,
    );
  }
  execute(
    'INSERT INTO claim_diagnoses (id, claim_id, icd_code, description) VALUES (?, ?, ?, ?)',
    uuid(),
    claimId,
    profile.problem.icd,
    profile.problem.description,
  );
  execute(
    'INSERT INTO claim_notes (id, claim_id, body, author_name, created_at) VALUES (?, ?, ?, ?, ?)',
    uuid(),
    claimId,
    billed
      ? `Eligibility verified with ${profile.payerName}. Submitted electronically.`
      : 'Held for coding review before submission.',
    'Rita Alvarez',
    isoDaysFromNow(daysAgo, 17),
  );

  const holdTag = queryOne("SELECT id FROM billing_tags WHERE name = 'Hold'");
  if (holdTag && status === 'draft') {
    execute('INSERT OR IGNORE INTO claim_tag_links (claim_id, tag_id) VALUES (?, ?)', claimId, String(holdTag.id));
  }
  return claimId;
}

export const COPAY_NOTE = 'Copay collected at check-in';

function ensureCopay(patientId: string, claimId: string, amount: number, paidAt: string) {
  if (queryOne('SELECT id FROM manual_payments WHERE patient_id = ? AND claim_id = ?', patientId, claimId)) return;
  execute(
    'INSERT INTO manual_payments (id, patient_id, claim_id, amount, method, note, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    uuid(),
    patientId,
    claimId,
    amount,
    'card',
    COPAY_NOTE,
    paidAt,
  );
}

function claimLinesFor(visit: TimelineVisit): ClaimLine[] {
  if (visit.tag === 'hist-88d-physical') return [PREVENTIVE_VISIT, CBC_LINE, LIPID_LINE];
  if (visit.tag === 'hist-21d-followup' || visit.tag === 'current-in-office') return [OFFICE_VISIT_MODERATE];
  return [OFFICE_VISIT];
}

function seedTimelineVisit(
  patientId: string,
  profile: PatientProfile,
  index: number,
  visit: TimelineVisit,
  step: number,
) {
  const serviceMode = visit.serviceMode ?? 'in-person';
  const reason = visitReason(profile, visit.tag);
  const hour = 8 + ((index + step) % 8);
  const scheduled = isoDaysFromNow(visit.daysAgo, hour, (index % 2) * 30);
  const apptId = ensureAppointment(patientId, reason, {
    status: visit.status,
    serviceMode,
    scheduled,
    providerEmail: profile.providerEmail,
    location: visit.visitType === 'Urgent Care' ? 'Urgent Care West' : 'Main Clinic',
    visitType: visit.visitType,
    withCheckIn: visit.status === 'completed' || visit.status === 'in-office',
  });

  if (serviceMode === 'virtual') ensureTelemedSession(apptId, visit.status === 'completed');
  if (!visit.clinical) return;

  const isUrgent = visit.visitType === 'Urgent Care';
  const encId = ensureEncounter(apptId, patientId, {
    status: visit.signed ? 'signed' : 'in-progress',
    signedAt: visit.signed ? isoDaysFromNow(visit.daysAgo, Math.min(hour + 2, 18)) : null,
    signedByEmail: profile.providerEmail,
    vitals: vitalsFor(profile, step, isUrgent && /fever/i.test(reason) ? { temp: 100.6 } : {}),
    allergies: profile.allergies,
    medications: profile.medications.map(medicationLine),
    hpi: isUrgent
      ? `${profile.firstName} presents with ${reason.toLowerCase()}. Symptoms began a few days ago.`
      : `${profile.firstName} presents for ${reason.toLowerCase()}. Reports taking medications as prescribed.`,
    assessment: isUrgent
      ? `${reason}. ${profile.problem.description} — stable.`
      : `${profile.problem.description} — stable on current regimen.`,
    plan: isUrgent
      ? 'Supportive care. Return if symptoms worsen or do not improve in a week.'
      : 'Continue current medications. Labs as ordered. Follow up in three months.',
  });

  ensureVisitOrders(patientId, encId, profile, index, visit);

  if (visit.claimStatus) {
    const claimId = ensureClaim(patientId, encId, profile, visit.claimStatus, visit.daysAgo, claimLinesFor(visit));
    if (visit.withPayment) ensureCopay(patientId, claimId, 25, isoDaysFromNow(visit.daysAgo, hour));
  }
}

function seedDemoPatient(patientId: string, profile: PatientProfile, index: number) {
  const fullName = `${profile.firstName} ${profile.lastName}`;

  ensureCoverage(patientId, profile);
  PATIENT_TIMELINE.forEach((visit, step) => seedTimelineVisit(patientId, profile, index, visit, step));

  ensurePatientDocument(patientId, 'Insurance card scan', 85, 'insurance');
  ensurePatientDocument(patientId, DOCUMENT_TITLES.physical, 88);
  ensurePatientDocument(patientId, DOCUMENT_TITLES.followUp, 55);
  ensurePatientDocument(patientId, DOCUMENT_TITLES.labReview, 21);
  ensureFaxOutbound(patientId, `Referral — ${fullName}`, 60);
  ensureFaxOutbound(patientId, `Records request — ${fullName}`, 30);
  ensurePatientTask(patientId, `Call patient — ${fullName}`, 75, 'completed');
  ensurePatientTask(patientId, `Review chart — ${fullName}`, 40, 'completed');
  ensurePatientTask(patientId, `Schedule follow-up — ${fullName}`, 8, 'open');

  if (queryOne("SELECT id FROM users WHERE patient_id = ? AND role = 'Patient'", patientId)) {
    ensurePortalWorkflows(patientId, profile);
  }
}

/* -------------------------------------------------------------------------- */
/* Alice Smith: the portal walkthrough patient                                */
/* -------------------------------------------------------------------------- */

/** The reason of Alice's next visit. Its presence marks a database seeded with this story. */
export const ALICE_NEXT_VISIT_REASON = 'Lipid panel review';
export const ALICE_NEXT_VISIT_DAYS = 4;
export const ALICE_BALANCE_DUE = 45;
export const ALICE_LIPID_THREAD = 'Your lipid panel results';

type StoryVisit = {
  reason: string;
  /** Defaults to her primary care clinician, Dr. Chen. */
  providerEmail?: string;
  daysAgo: number;
  hour: number;
  minute?: number;
  serviceMode?: 'in-person' | 'virtual';
  location?: 'Main Clinic' | 'Urgent Care West';
  visitType: string;
  status: 'completed' | 'prebooked';
  vitals?: Partial<Vitals>;
  hpi?: string;
  assessment?: string;
  plan?: string;
  claim?: { status: 'paid' | 'submitted'; lines: ClaimLine[]; insurancePaid: number; copay: number; eraCheck: string };
};

const ALICE_VISITS: StoryVisit[] = [
  {
    reason: 'Annual physical',
    daysAgo: 88,
    hour: 9,
    visitType: 'Annual Physical',
    status: 'completed',
    vitals: { sys: 138, dia: 86, hr: 76, weight: 164 },
    hpi: 'Alice presents for her annual physical. Feels well. Home blood pressure readings have run in the 130s–140s over 80s.',
    assessment:
      'Elevated blood pressure on repeat readings, consistent with stage 1 hypertension. Otherwise healthy adult.',
    plan: 'Start lisinopril 10 mg once daily. Home blood pressure log. Video check-in in 8 weeks. Fasting lipid panel at the next follow-up.',
    claim: { status: 'paid', lines: [PREVENTIVE_VISIT, CBC_LINE], insurancePaid: 280, copay: 0, eraCheck: 'CHK-88421' },
  },
  {
    reason: 'Blood pressure telehealth check-in',
    daysAgo: 60,
    hour: 12,
    minute: 30,
    serviceMode: 'virtual',
    visitType: 'Virtual Visit',
    status: 'completed',
    vitals: { sys: 132, dia: 82, hr: 72 },
    hpi: 'Video visit. Home readings average 132/82 on lisinopril. No cough, dizziness or swelling.',
    assessment: 'Essential hypertension, improving on lisinopril.',
    plan: 'Continue lisinopril 10 mg daily. In-person follow-up in about six weeks.',
    claim: { status: 'paid', lines: [OFFICE_VISIT], insurancePaid: 100, copay: 25, eraCheck: 'CHK-91555' },
  },
  {
    reason: 'Sinus congestion and cough',
    daysAgo: 33,
    hour: 17,
    location: 'Urgent Care West',
    visitType: 'Urgent Care',
    status: 'completed',
    vitals: { temp: 99.1, sys: 130, dia: 80, hr: 84 },
    hpi: 'Five days of nasal congestion, facial pressure and a dry cough. No fever at home, no shortness of breath.',
    assessment: 'Acute viral rhinosinusitis.',
    plan: 'Fluticasone nasal spray daily, saline rinses, fluids. Return if symptoms last beyond 10 days or fever develops.',
    claim: { status: 'paid', lines: [OFFICE_VISIT], insurancePaid: 100, copay: 25, eraCheck: 'CHK-91555' },
  },
  {
    reason: 'Blood pressure follow-up',
    daysAgo: 21,
    hour: 10,
    visitType: 'Follow-up',
    status: 'completed',
    vitals: { sys: 128, dia: 80, hr: 70, weight: 161 },
    hpi: 'Follow-up for hypertension. Taking lisinopril daily without side effects. Sinus symptoms resolved.',
    assessment: 'Essential hypertension, controlled on lisinopril 10 mg (128/80 today).',
    plan: 'Continue lisinopril; new 30-day prescription with 2 refills sent to Riverbend Pharmacy. Fasting lipid panel ordered. Review results at a follow-up visit.',
    claim: { status: 'submitted', lines: [OFFICE_VISIT_MODERATE], insurancePaid: 140, copay: 0, eraCheck: 'CHK-92307' },
  },
  {
    reason: ALICE_NEXT_VISIT_REASON,
    daysAgo: -ALICE_NEXT_VISIT_DAYS,
    hour: 9,
    minute: 30,
    visitType: 'Follow-up',
    status: 'prebooked',
  },
  // Her earliest visit in the story, listed last so the visits above keep their vitals variation.
  {
    reason: 'A1C screening',
    providerEmail: PROVIDERS.raman,
    daysAgo: 150,
    hour: 14,
    visitType: 'Follow-up',
    status: 'completed',
    vitals: { sys: 134, dia: 84, hr: 74, weight: 166 },
    hpi: 'Referred for diabetes screening: her mother has type 2 diabetes. No increased thirst, urination or weight change.',
    assessment: 'Hemoglobin A1C 5.5%, in the normal range. No diabetes or prediabetes.',
    plan: 'Repeat A1C in three years, sooner with symptoms. Blood pressure borderline today; recheck with primary care at her annual physical.',
    claim: { status: 'paid', lines: [OFFICE_VISIT, HBA1C_LINE], insurancePaid: 130, copay: 25, eraCheck: 'CHK-86014' },
  },
];

const ALICE_MESSAGES: MessageSpec[] = [
  {
    daysAgo: 87,
    subject: 'Your annual physical',
    providerMessage:
      'Hi Alice, it was good to see you yesterday. Your blood count came back normal. Because your blood pressure was 138/86, I have started lisinopril 10 mg once a day. Please keep a log of home readings and we will check in by video in about two months. Dr. Chen',
    patientMessage: 'Will do. I picked up the prescription at Riverbend this afternoon.',
  },
  {
    daysAgo: 57,
    subject: 'Lisinopril refill',
    providerMessage:
      'Your lisinopril refill was sent to Riverbend Pharmacy. Your home readings already look better. Keep it up!',
    patientMessage: 'Thank you, picked it up today.',
  },
  {
    daysAgo: 4,
    subject: ALICE_LIPID_THREAD,
    providerMessage:
      'Hi Alice, your fasting lipid panel is back. Your LDL cholesterol is 142 mg/dL, a little above the goal of under 130 we talked about. This is not urgent. Let’s go over diet, activity and whether a statin makes sense at your follow-up visit in a few days. Dr. Chen',
  },
  {
    // Dr. Chen asked cardiology for an e-consult on the same result; Alice has read and answered it.
    daysAgo: 3,
    providerEmail: PROVIDERS.okafor,
    subject: 'Your LDL and heart health',
    providerMessage:
      'Hi Alice, Dr. Chen asked me to look over your lipid results. With an LDL of 142 mg/dL, blood pressure now controlled and no history of heart disease, your heart risk is low. I agree with starting with diet and activity. Dr. Chen will talk through the options with you at your visit, and you don’t need a cardiology appointment now. Dr. Okafor',
    patientMessage: 'Thank you, that is reassuring. I will bring my questions to my visit with Dr. Chen.',
  },
];

function ensureEra(check: string, payer: string, total: number, daysAgo: number): string {
  const existing = queryOne('SELECT id FROM eras WHERE check_number = ?', check);
  if (existing) return String(existing.id);
  const id = uuid();
  execute(
    'INSERT INTO eras (id, payer_name, check_number, total_amount, received_at) VALUES (?, ?, ?, ?, ?)',
    id,
    payer,
    check,
    total,
    isoDaysFromNow(daysAgo, 8),
  );
  return id;
}

function ensureInsurancePayment(eraId: string, claimId: string, patientName: string, amount: number) {
  if (queryOne('SELECT id FROM era_payments WHERE claim_id = ?', claimId)) return;
  const era = queryOne('SELECT received_at FROM eras WHERE id = ?', eraId);
  execute(
    'INSERT INTO era_payments (id, era_id, claim_id, patient_name, paid_amount, status, posted_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    uuid(),
    eraId,
    claimId,
    patientName,
    amount,
    'matched',
    era?.received_at ? String(era.received_at) : null,
  );
}

function seedAliceStory(patientId: string, profile: PatientProfile) {
  const fullName = `${profile.firstName} ${profile.lastName}`;
  const [lisinopril, fluticasone] = profile.medications;
  ensureCoverage(patientId, profile);

  // The newest ERA from Alice's plan pays her latest visit; the historical batches pay the earlier ones.
  for (const batch of ERA_BATCHES) ensureEra(batch.check, batch.payer, batch.total, batch.daysAgo);
  ensureEra('CHK-92307', profile.payerName, 140, 6);
  ensureEra('CHK-86014', profile.payerName, 130, 140);

  ALICE_VISITS.forEach((visit, step) => {
    const serviceMode = visit.serviceMode ?? 'in-person';
    const scheduled = isoDaysFromNow(visit.daysAgo, visit.hour, visit.minute ?? 0);
    const apptId = ensureAppointment(patientId, visit.reason, {
      status: visit.status,
      serviceMode,
      scheduled,
      providerEmail: visit.providerEmail ?? profile.providerEmail,
      location: visit.location ?? 'Main Clinic',
      visitType: visit.visitType,
      withCheckIn: visit.status === 'completed' && serviceMode === 'in-person',
    });
    if (serviceMode === 'virtual') ensureTelemedSession(apptId, true);
    if (visit.status !== 'completed') return;

    // Lisinopril starts at the physical; fluticasone is added at the sinus visit.
    const meds = visit.daysAgo >= 88 ? [] : visit.daysAgo > 33 ? [lisinopril] : [lisinopril, fluticasone];
    const encId = ensureEncounter(apptId, patientId, {
      status: 'signed',
      signedAt: isoDaysFromNow(visit.daysAgo, Math.min(visit.hour + 2, 19)),
      signedByEmail: visit.providerEmail ?? profile.providerEmail,
      vitals: vitalsFor(profile, step, visit.vitals),
      allergies: profile.allergies,
      medications: meds.map(medicationLine),
      hpi: visit.hpi ?? '',
      assessment: visit.assessment ?? '',
      plan: visit.plan ?? '',
    });

    if (visit.daysAgo === 88) {
      ensureLab(encId, 'CBC with differential', isoDaysFromNow(88, 9), isoDaysFromNow(87, 8), [
        { value: '6.4', unit: 'K/uL', abnormal: false, ...CBC_WBC_RANGE },
        { value: '251', unit: 'K/uL', abnormal: false, ...CBC_PLATELET_RANGE },
      ]);
    }
    if (visit.daysAgo === 150) {
      ensureLab(encId, 'Hemoglobin A1C', isoDaysFromNow(150, 14, 30), isoDaysFromNow(149, 9), [
        { value: '5.5', unit: '%', abnormal: false, ...THEME_LAB_RANGES['Hemoglobin A1c'] },
      ]);
    }
    if (visit.daysAgo === 33)
      ensurePrescription(patientId, encId, fluticasone, profile.pharmacy, isoDaysFromNow(33, 18));
    if (visit.daysAgo === 21) {
      // Thirty tablets sent 21 days ago run out 9 days from now, five days after the next visit;
      // two refills remain.
      ensurePrescription(patientId, encId, lisinopril, profile.pharmacy, isoDaysFromNow(21, 11));
      // Drawn fasting six days ago, resulted the next morning.
      ensureLab(encId, 'Lipid panel', isoDaysFromNow(21, 10, 30), isoDaysFromNow(5, 7, 45), [
        // LDL cholesterol against the goal Dr. Chen set with her: under 130 mg/dL.
        { value: '142', unit: 'mg/dL', abnormal: true, high: 130 },
      ]);
    }

    if (visit.claim) {
      const c = visit.claim;
      const claimId = ensureClaim(patientId, encId, profile, c.status, visit.daysAgo, c.lines);
      const eraId = queryOne('SELECT id FROM eras WHERE check_number = ?', c.eraCheck);
      if (eraId) ensureInsurancePayment(String(eraId.id), claimId, fullName, c.insurancePaid);
      if (c.copay > 0) ensureCopay(patientId, claimId, c.copay, isoDaysFromNow(visit.daysAgo, visit.hour));
    }
  });

  // Intake for the next visit: contact details done, medical history half filled in.
  const next = findAppointment(patientId, ALICE_NEXT_VISIT_REASON);
  if (next) {
    const progress = (slug: string) =>
      queryOne(
        `SELECT pr.id, pr.answers_json FROM paperwork_responses pr JOIN questionnaires q ON q.id = pr.questionnaire_id
         WHERE pr.appointment_id = ? AND q.slug = ?`,
        String(next.id),
        slug,
      );
    const contact = progress('contact-information');
    if (contact && String(contact.answers_json) === '{}') {
      execute(
        'UPDATE paperwork_responses SET answers_json = ?, completed = 1, submitted_at = ? WHERE id = ?',
        JSON.stringify({
          phone: profile.phone,
          email: 'alice.smith@se-tools.net',
          addressLine: profile.address.line,
          city: profile.address.city,
          state: profile.address.state,
          zip: profile.address.zip,
        }),
        isoDaysFromNow(2, 20, 15),
        String(contact.id),
      );
    }
    const history = progress('medical-history');
    if (history && String(history.answers_json) === '{}') {
      execute(
        'UPDATE paperwork_responses SET answers_json = ? WHERE id = ?',
        JSON.stringify({
          allergies: 'Penicillin (hives)',
          medications: 'Lisinopril 10 mg once daily; fluticasone nasal spray as needed',
        }),
        String(history.id),
      );
    }
  }

  for (const msg of ALICE_MESSAGES) ensureMessageThread(patientId, msg.providerEmail ?? profile.providerEmail, msg);

  ensureRefill(
    patientId,
    profile,
    { ...lisinopril, refills: 0 },
    'approved',
    58,
    'Approved by Dr. Chen — 30-day supply',
  );

  ensurePatientDocument(patientId, 'Insurance card scan', 88, 'insurance');
  ensurePatientDocument(patientId, DOCUMENT_TITLES.physical, 88);
  ensurePatientDocument(patientId, 'After-visit summary — Blood pressure follow-up', 21);
  ensurePatientDocument(patientId, 'Lipid panel report', 5, 'lab');
  ensurePatientTask(
    patientId,
    `Call patient — ${fullName}`,
    86,
    'completed',
    'Confirm the lisinopril start and home blood pressure log.',
  );
  ensurePatientTask(
    patientId,
    `Confirm visit and intake forms — ${fullName}`,
    2,
    'open',
    'Lipid panel review with Dr. Chen. Insurance and consent forms still to do.',
  );
}

function hasStory(patientId: string): boolean {
  return Boolean(findAppointment(patientId, ALICE_NEXT_VISIT_REASON));
}

function ensureHistoricalEras(skipNames: Set<string>) {
  const patients = queryAll(
    'SELECT first_name, last_name FROM patients ORDER BY created_at, rowid LIMIT ?',
    SEEDED_PATIENT_COUNT,
  );

  for (const batch of ERA_BATCHES) {
    const eraId = ensureEra(batch.check, batch.payer, batch.total, batch.daysAgo);
    for (let i = 0; i < patients.length; i++) {
      const name = `${String(patients[i].first_name)} ${String(patients[i].last_name)}`;
      if (skipNames.has(name)) continue;
      if (queryOne('SELECT id FROM era_payments WHERE era_id = ? AND patient_name = ?', eraId, name)) continue;
      if (i % 3 !== batch.daysAgo % 3) continue;
      execute(
        'INSERT INTO era_payments (id, era_id, patient_name, paid_amount, status) VALUES (?, ?, ?, ?, ?)',
        uuid(),
        eraId,
        name,
        75 + ((i * 17) % 120),
        i % 2 === 0 ? 'unmatched' : 'matched',
      );
    }
  }
}

const UNSOLICITED_TESTS = [
  { test: 'HbA1c', value: '6.1', unit: '%' },
  { test: 'TSH', value: '2.4', unit: 'mIU/L' },
  { test: 'Lipid Panel', value: '5.6', unit: 'mmol/L' },
  { test: 'Vitamin D', value: '24', unit: 'ng/mL' },
  { test: 'PSA', value: '1.2', unit: 'ng/mL' },
];

function ensureUnsolicitedLabsHistory() {
  const patients = queryAll(
    'SELECT first_name, last_name FROM patients ORDER BY created_at, rowid LIMIT ?',
    SEEDED_PATIENT_COUNT,
  );
  for (let i = 0; i < patients.length; i++) {
    const name = `${String(patients[i].first_name)} ${String(patients[i].last_name)}`;
    const t = UNSOLICITED_TESTS[i % UNSOLICITED_TESTS.length];
    const daysAgo = 80 - i * 6;
    if (daysAgo < 7) continue;
    if (queryOne('SELECT id FROM unsolicited_lab_results WHERE patient_name = ? AND test_name = ?', name, t.test))
      continue;
    execute(
      'INSERT INTO unsolicited_lab_results (id, patient_name, test_name, result_value, result_unit, status, received_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      uuid(),
      name,
      t.test,
      t.value,
      t.unit,
      'inbox',
      isoDaysFromNow(daysAgo, 7),
    );
  }
}

function ensureStaffWorkflowHistory() {
  const staffId = getStaffId();
  if (!staffId) return;

  for (const t of STAFF_TASKS) {
    if (queryOne('SELECT id FROM tasks WHERE title = ? AND assignee_id = ?', t.title, staffId)) continue;
    execute(
      'INSERT INTO tasks (id, title, description, status, priority, assignee_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      uuid(),
      t.title,
      t.description,
      t.status,
      t.priority,
      staffId,
      isoDaysFromNow(t.daysAgo, 9),
    );
  }

  for (const t of PROVIDER_TASKS) {
    const pid = providerId(t.email);
    if (!pid) continue;
    if (queryOne('SELECT id FROM tasks WHERE title = ? AND assignee_id = ?', t.title, pid)) continue;
    execute(
      'INSERT INTO tasks (id, title, description, status, priority, assignee_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      uuid(),
      t.title,
      'Clinician inbox',
      'completed',
      'normal',
      pid,
      isoDaysFromNow(t.daysAgo, 10),
    );
  }
}

function ensureFaxInboundHistory() {
  const items = [
    { sender: FAX_NUMBERS.inbound[0], daysAgo: 77, pages: 3 },
    { sender: FAX_NUMBERS.inbound[1], daysAgo: 49, pages: 1 },
    { sender: FAX_NUMBERS.inbound[2], daysAgo: 22, pages: 2 },
  ];
  for (const item of items) {
    if (queryOne('SELECT id FROM fax_inbound WHERE sender_fax = ? AND pages = ?', item.sender, item.pages)) continue;
    execute(
      'INSERT INTO fax_inbound (id, sender_fax, status, pages, received_at) VALUES (?, ?, ?, ?, ?)',
      uuid(),
      item.sender,
      'unmatched',
      item.pages,
      isoDaysFromNow(item.daysAgo, 11),
    );
  }
}

/**
 * Idempotent 90-day demo history for the seeded patients and staff workflows.
 *
 * A patient whose name differs from the profile at their position was seeded
 * by an older version of this file; their history already exists and is left
 * alone (migration 0006 rewrites its wording). Alice's story is only written
 * into a database that has none of her visits yet, or already has the story.
 */
export function ensureDemoPatientWorkflows() {
  if (!queryOne('SELECT id FROM patients LIMIT 1')) return;

  const patients = queryAll(
    'SELECT id, first_name, last_name FROM patients ORDER BY created_at, rowid LIMIT ?',
    SEEDED_PATIENT_COUNT,
  );
  const storyNames = new Set<string>();
  patients.forEach((row, i) => {
    const profile = PATIENT_PROFILES[i];
    if (!profile || row.first_name !== profile.firstName || row.last_name !== profile.lastName) return;
    const patientId = String(row.id);
    if (i === 0) {
      storyNames.add(`${profile.firstName} ${profile.lastName}`);
      const hasVisits = Boolean(queryOne('SELECT id FROM appointments WHERE patient_id = ? LIMIT 1', patientId));
      if (!hasVisits || hasStory(patientId)) seedAliceStory(patientId, profile);
      return;
    }
    seedDemoPatient(patientId, profile, i);
  });

  ensureHistoricalEras(storyNames);
  ensureUnsolicitedLabsHistory();
  ensureStaffWorkflowHistory();
  ensureFaxInboundHistory();
}
