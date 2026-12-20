import type {
  Appointment,
  PortalMedication,
  MessageThread,
  MessageThreadDetail,
  PaperworkProgress,
  PaperworkStep,
  Patient,
  PortalLabResult,
  RefillRequest,
  TimeSlot,
} from '@careconnect/api-client';
import type { AuthUser } from '@careconnect/types';
import type { HomeMedication } from '../lib/homeTimeline';

// Story fixtures. Times are local wall-clock values so a story renders the
// same days and times in any simulator time zone, and nothing depends on
// the real clock: anything relative to "now" uses `storyNow`, so stories show
// the same dates on each run.
const at = (month: number, day: number, hour: number, minute = 0) =>
  new Date(2026, month - 1, day, hour, minute).toISOString();

/**
 * The fixed "now" for time-dependent stories (countdowns, relative dates):
 * Sunday 18 October 2026, 2:05 PM local time, two days before the wellness
 * visit. The web portal's stories use the same moment (STORY_NOW,
 * 2026-10-18T14:05:00-05:00 in Chicago), so both apps tell Alice's day alike.
 */
export const storyNow = at(10, 18, 14, 5);

/** The wellness visit's place, as the portal fixture names it. */
export const wellnessLocation = 'Northside Clinic · Suite 200';

export const patientUser: AuthUser = {
  id: 'u-alice',
  email: 'alice.smith@se-tools.net',
  firstName: 'Alice',
  lastName: 'Smith',
  role: 'Patient',
  patientId: 'p-alice',
};

const alice: Patient = {
  id: 'p-alice',
  firstName: 'Alice',
  lastName: 'Smith',
  dateOfBirth: '1988-04-12',
  gender: 'female',
  phone: '(555) 010-2231',
  email: 'alice.smith@se-tools.net',
};

export const alicePatient = alice;

const visit = (
  id: string,
  status: Appointment['status'],
  scheduledTime: string,
  reasonForVisit: string,
  provider: string,
  serviceMode: Appointment['serviceMode'] = 'in-person',
  location = 'Northside Clinic',
): Appointment => ({
  id,
  patientId: 'p-alice',
  patient: alice,
  status,
  serviceMode,
  reasonForVisit,
  scheduledTime,
  location: serviceMode === 'virtual' ? 'Virtual' : location,
  provider,
  visitType: 'followup',
});

/**
 * Alice's visits around `storyNow`, matching the portal's: the wellness visit
 * on Tuesday is next, then a video follow-up and a thyroid visit; the past
 * holds a blood pressure check, the fasting draw behind Friday's lipid result,
 * a cancelled sick visit and a physical. The first four keep their roles
 * (upcoming in person, upcoming by video, completed, cancelled) for the
 * stories that pick them by index.
 */
export const appointments: Appointment[] = [
  visit('a-1', 'prebooked', at(10, 20, 9, 30), 'Annual wellness visit', 'Dr. Maya Chen', 'in-person', wellnessLocation),
  visit('a-2', 'prebooked', at(10, 29, 16, 30), 'Follow-up on blood pressure', 'Dr. Samuel Okafor', 'virtual'),
  visit('a-3', 'completed', at(10, 14, 13, 45), 'Blood pressure check', 'Dr. Samuel Okafor'),
  visit('a-4', 'cancelled', at(9, 28, 15, 0), 'Cough and congestion', 'Dr. Maya Chen'),
  visit('a-5', 'prebooked', at(11, 5, 11, 0), 'Thyroid follow-up', 'Dr. Priya Raman'),
  visit('a-6', 'completed', at(10, 12, 8, 30), 'Fasting lab draw', 'Dr. Samuel Okafor'),
  visit('a-7', 'completed', at(9, 14, 14, 0), 'Sports physical', 'Dr. Maya Chen'),
];

const step = (id: string, slug: string, title: string, completed: boolean): PaperworkStep => ({
  id,
  responseId: `r-${id}`,
  slug,
  title,
  completed,
  answers: {},
  schema: { pages: [] },
});

/** Intake paperwork for the wellness visit: three of four forms done, as in the portal. */
export const paperworkIncomplete: PaperworkProgress = {
  total: 4,
  completed: 3,
  complete: false,
  percent: 75,
  steps: [
    step('s-1', 'demographics', 'Demographics', true),
    step('s-2', 'insurance', 'Insurance', true),
    step('s-3', 'medical-history', 'Medical history', true),
    step('s-4', 'consent', 'Consent to treat', false),
  ],
};

export const paperworkComplete: PaperworkProgress = {
  ...paperworkIncomplete,
  completed: 4,
  complete: true,
  percent: 100,
  steps: paperworkIncomplete.steps.map((s) => ({ ...s, completed: true })),
};

/** Dr. Okafor's note on the lipid panel, word for word as in the portal fixture. */
const lipidNote = 'Your lipid panel is back and looks good overall. Let’s talk through the LDL number on Tuesday.';

/** Two unread messages, as in the portal: Dr. Okafor's lipid note and Dr. Chen's visit prep. */
export const threads: MessageThread[] = [
  {
    id: 't-1',
    subject: 'Your lipid panel',
    status: 'open',
    providerName: 'Dr. Samuel Okafor',
    updatedAt: at(10, 18, 12, 5),
    unreadCount: 1,
    lastPreview: lipidNote,
  },
  {
    id: 't-2',
    subject: 'Before your wellness visit',
    status: 'open',
    providerName: 'Dr. Maya Chen',
    updatedAt: at(10, 16, 16, 40),
    unreadCount: 1,
    lastPreview: 'Please bring your blood pressure log and a list of everything you take, including supplements.',
  },
  {
    id: 't-3',
    subject: 'Home blood pressure readings',
    status: 'closed',
    providerName: 'Dr. Samuel Okafor',
    updatedAt: at(10, 2, 11, 15),
    unreadCount: 0,
    lastPreview: 'Thanks for sending these. Let’s recheck it in the office on the 14th.',
  },
];

export const threadDetail: MessageThreadDetail = {
  id: 't-1',
  subject: 'Your lipid panel',
  providerName: 'Dr. Samuel Okafor',
  messages: [
    {
      id: 'm-1',
      senderRole: 'patient',
      body: 'Hi Dr. Okafor, I saw my lipid panel was posted. Is there anything I should do before Tuesday?',
      createdAt: at(10, 17, 18, 42),
    },
    {
      id: 'm-2',
      senderRole: 'provider',
      body: `${lipidNote}\n\nKeep taking atorvastatin as usual; no need to fast before the visit.`,
      createdAt: at(10, 18, 12, 5),
    },
  ],
};

const slot = (id: string, month: number, day: number, hour: number, minute: number, provider: string): TimeSlot => ({
  id,
  startTime: at(month, day, hour, minute),
  endTime: at(month, day, hour, minute + 30),
  available: true,
  provider,
  providerId: provider.toLowerCase().replace(/[^a-z]+/g, '-'),
  location: 'Northside Clinic',
  locationId: 'loc-northside',
});

/** Open times on the next weekdays after `storyNow`. */
export const slots: TimeSlot[] = [
  slot('sl-1', 10, 19, 9, 0, 'Dr. Maya Chen'),
  slot('sl-2', 10, 19, 9, 30, 'Dr. Maya Chen'),
  slot('sl-3', 10, 19, 11, 0, 'Dr. Samuel Okafor'),
  slot('sl-4', 10, 19, 14, 30, 'Dr. Maya Chen'),
  slot('sl-5', 10, 20, 8, 30, 'Dr. Priya Raman'),
  slot('sl-6', 10, 20, 10, 0, 'Dr. Priya Raman'),
  slot('sl-7', 10, 21, 13, 0, 'Dr. Maya Chen'),
  slot('sl-8', 10, 22, 9, 0, 'Dr. Samuel Okafor'),
  slot('sl-9', 10, 23, 15, 0, 'Dr. Priya Raman'),
];

export const medications: PortalMedication[] = [
  {
    id: 'rx-1',
    medication: 'Lisinopril',
    dosage: '10 mg, once daily',
    pharmacy: 'Riverbend Pharmacy',
    status: 'active',
    orderedAt: at(7, 14, 16, 30),
    source: 'erx',
  },
  {
    id: 'rx-2',
    medication: 'Atorvastatin',
    dosage: '20 mg, at bedtime',
    pharmacy: 'Riverbend Pharmacy',
    status: 'active',
    orderedAt: at(9, 14, 14, 40),
    source: 'encounter',
  },
];

/**
 * Medications with a run-out date, for the home timeline's refill reminder:
 * Lisinopril runs out on Friday 23 October, as in the portal.
 */
export const medicationsWithSupply: HomeMedication[] = [
  { ...medications[0], runsOutAt: at(10, 23, 12, 0) },
  { ...medications[1], runsOutAt: at(12, 2, 12, 0) },
];

/**
 * A refill request waiting on the care team. The default home has none (as in
 * the portal); the timeline's RefillRequested story adds it.
 */
export const refillRequests: RefillRequest[] = [
  {
    id: 'rr-1',
    medication: 'Atorvastatin',
    dosage: '20 mg, at bedtime',
    pharmacy: 'Riverbend Pharmacy',
    status: 'pending',
    requestedAt: at(10, 17, 8, 20),
  },
];

/** Friday's lipid panel, which Dr. Okafor wrote about in thread t-1. */
export const labResults: PortalLabResult[] = [
  {
    orderId: 'lab-1',
    testName: 'Lipid panel',
    orderStatus: 'resulted',
    orderedAt: at(10, 12, 8, 30),
    resultId: 'lr-1',
    resultValue: '128',
    resultUnit: 'mg/dL LDL',
    abnormal: false,
    resultedAt: at(10, 16, 10, 20),
    providerName: 'Dr. Samuel Okafor',
  },
];

export const balanceDue = 45;
