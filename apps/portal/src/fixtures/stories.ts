import type {
  Appointment,
  MessageThreadDetail,
  PortalBillingSummary,
  PortalLabResult,
  PortalMedication,
  RefillRequest,
  TimeSlot,
} from '@careconnect/api-client';
import type { AppointmentSummary } from '../components/AppointmentSummaryCard';
import type { CareTeamMember, HomeSummary } from '../components/HomeView';

/**
 * Story fixtures. Every time-dependent story pins the clock to STORY_NOW and the zone to
 * STORY_TIME_ZONE, so countdowns, greetings and slot boards render the same on every run and in
 * every browser. Only the `LiveClock` stories read the real clock, on purpose.
 */
export const STORY_TIME_ZONE = 'America/Chicago';

/** Sunday afternoon, two days before the wellness visit. */
export const STORY_NOW = '2026-10-18T14:05:00-05:00';

/** The morning of the visit: 3 h 20 min to go. */
export const STORY_NOW_VISIT_DAY = '2026-10-20T06:10:00-05:00';

export const wellnessVisit: AppointmentSummary = {
  id: 'visit-wellness',
  reason: 'Annual wellness visit',
  dateLabel: 'Tuesday, October 20, 2026',
  timeLabel: '9:30 AM CDT',
  dateTime: '2026-10-20T09:30:00-05:00',
  provider: 'Dr. Maya Chen',
  location: 'Northside Clinic · Suite 200',
  serviceMode: 'in-person',
};

export const videoVisit: AppointmentSummary = {
  ...wellnessVisit,
  id: 'visit-video',
  reason: 'Follow-up on blood pressure',
  location: 'Video visit',
  serviceMode: 'virtual',
};

export const homeSummary: HomeSummary = {
  unread: 2,
  latestMessage: {
    threadId: 'thread-lipids',
    subject: 'Your lipid panel',
    providerName: 'Dr. Samuel Okafor',
    preview: 'Your lipid panel is back and looks good overall. Let’s talk through the LDL number on Tuesday.',
    updatedAt: '2026-10-18T12:05:00-05:00',
  },
  latestResult: {
    orderId: 'order-lipids',
    testName: 'Lipid panel',
    providerName: 'Dr. Samuel Okafor',
    resultedAt: '2026-10-16T10:20:00-05:00',
  },
  balance: 45,
  lastClaimAt: '2026-09-14T15:00:00-05:00',
  balanceDueAt: '2026-11-01T12:00:00-05:00',
  medications: [
    {
      id: 'med-lisinopril',
      name: 'Lisinopril',
      dosage: '10 mg',
      status: 'active',
      runsOutAt: '2026-10-23T12:00:00-05:00',
    },
    {
      id: 'med-atorvastatin',
      name: 'Atorvastatin',
      dosage: '20 mg',
      status: 'active',
      runsOutAt: '2026-12-02T12:00:00-05:00',
    },
  ],
  resultsToReview: 1,
};

/** Alice's care team: the three demo clinicians with stand-in portraits. */
export const careTeam: CareTeamMember[] = [
  { name: 'Dr. Maya Chen', role: 'Primary care' },
  { name: 'Dr. Samuel Okafor', role: 'Cardiology' },
  { name: 'Dr. Priya Raman', role: 'Endocrinology' },
];

/** Intake paperwork for the wellness visit: one form still to do. */
export const wellnessPaperwork = { completed: 3, total: 4 };

/** A conversation with the care team, oldest first. */
export const lipidThread: MessageThreadDetail = {
  id: 'thread-lipids',
  subject: 'Your lipid panel',
  providerName: 'Dr. Samuel Okafor',
  messages: [
    {
      id: 'm1',
      senderRole: 'patient',
      body: 'Hi Dr. Okafor, I saw my lipid panel was posted. Is there anything I should do before Tuesday?',
      createdAt: '2026-10-17T18:42:00-05:00',
      readAt: '2026-10-17T19:00:00-05:00',
    },
    {
      id: 'm2',
      senderRole: 'provider',
      body: 'Your lipid panel is back and looks good overall. Let’s talk through the LDL number on Tuesday.\n\nKeep taking atorvastatin as usual; no need to fast before the visit.',
      createdAt: '2026-10-18T12:05:00-05:00',
    },
  ],
};

const PROVIDERS = [
  { provider: 'Dr. Maya Chen', providerId: 'prov-chen' },
  { provider: 'Dr. Samuel Okafor', providerId: 'prov-okafor' },
  { provider: 'Dr. Priya Raman', providerId: 'prov-raman' },
];

/** Open times over three days from `from`, 9:00 to 16:00 on the hour, two of them already taken. */
export function makeSlots(from: string | Date, days = 3): TimeSlot[] {
  const base = new Date(from);
  const slots: TimeSlot[] = [];
  for (let d = 1; d <= days; d++) {
    for (let h = 0; h < 6; h++) {
      const start = new Date(base);
      start.setDate(base.getDate() + d);
      start.setHours(9 + h + (h > 2 ? 1 : 0), h % 2 ? 30 : 0, 0, 0);
      const end = new Date(start.getTime() + 30 * 60_000);
      const p = PROVIDERS[(d + h) % PROVIDERS.length];
      slots.push({
        id: `slot-${d}-${h}`,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        available: !(d === 1 && h === 2) && !(d === 2 && h === 4),
        ...p,
        location: 'Northside Clinic',
        locationId: 'loc-northside',
      });
    }
  }
  return slots;
}

/** Fixed slots for deterministic stories, written out as ISO instants. */
export const storySlots: TimeSlot[] = [
  ['2026-10-19', ['09:00', '09:30', '10:00', '13:00', '14:30', '15:00']],
  ['2026-10-20', ['09:30', '11:00', '13:30', '16:00']],
  ['2026-10-21', ['08:30', '09:00', '10:30', '11:00', '14:00']],
].flatMap(([day, times], d) =>
  (times as string[]).map((t, i) => {
    const start = new Date(`${day}T${t}:00-05:00`);
    const p = PROVIDERS[(d + i) % PROVIDERS.length];
    return {
      id: `slot-${day}-${t}`,
      startTime: start.toISOString(),
      endTime: new Date(start.getTime() + 30 * 60_000).toISOString(),
      available: true,
      ...p,
      location: 'Northside Clinic',
      locationId: 'loc-northside',
    };
  }),
);

/** A billing account with a balance, three claims and one payment. */
export const billingSummary: PortalBillingSummary = {
  balance: 45,
  claims: [
    {
      id: 'clm-1',
      status: 'submitted',
      payerName: 'Prairie Mutual Health',
      totalAmount: 210,
      submittedAt: '2026-09-15T10:00:00-05:00',
      createdAt: '2026-09-14T15:00:00-05:00',
    },
    {
      id: 'clm-2',
      status: 'paid',
      payerName: 'Prairie Mutual Health',
      totalAmount: 145.5,
      submittedAt: '2026-07-02T10:00:00-05:00',
      createdAt: '2026-07-01T11:00:00-05:00',
    },
    {
      id: 'clm-3',
      status: 'denied',
      payerName: 'Self-pay',
      totalAmount: 1280,
      submittedAt: '2026-05-20T10:00:00-05:00',
      createdAt: '2026-05-19T09:00:00-05:00',
    },
  ],
  recentPayments: [{ id: 'pay-1', amount: 25, method: 'card', createdAt: '2026-08-03T12:00:00-05:00' }],
};

const alice: Appointment['patient'] = {
  id: 'pat-alice',
  firstName: 'Alice',
  lastName: 'Smith',
  dateOfBirth: '1984-03-12',
  gender: 'female',
  phone: '555-0101',
  email: 'alice.smith@se-tools.net',
};

const visit = (
  id: string,
  status: Appointment['status'],
  scheduledTime: string,
  reasonForVisit: string,
  provider: string,
  serviceMode: Appointment['serviceMode'] = 'in-person',
): Appointment => ({
  id,
  patientId: alice.id,
  patient: alice,
  status,
  serviceMode,
  reasonForVisit,
  scheduledTime,
  location: 'Northside Clinic',
  provider,
  visitType: 'office',
  ...(status === 'in-office' ? { checkInTime: scheduledTime } : {}),
});

/**
 * Alice's visits around STORY_NOW (Sunday Oct 18, 2:05 PM): nothing today, the wellness visit on
 * Tuesday next, then a video follow-up and a thyroid visit, and four in the past (the most recent
 * a blood pressure check, then the fasting draw behind Friday's lipid result). The Expo app's
 * story fixtures hold the same visits.
 */
export const storyVisits: Appointment[] = [
  visit('v-wellness', 'prebooked', '2026-10-20T09:30:00-05:00', 'Annual wellness visit', 'Dr. Maya Chen'),
  visit(
    'v-bp-video',
    'prebooked',
    '2026-10-29T16:30:00-05:00',
    'Follow-up on blood pressure',
    'Dr. Samuel Okafor',
    'virtual',
  ),
  visit('v-thyroid', 'prebooked', '2026-11-05T11:00:00-06:00', 'Thyroid follow-up', 'Dr. Priya Raman'),
  visit('v-bp', 'completed', '2026-10-14T13:45:00-05:00', 'Blood pressure check', 'Dr. Samuel Okafor'),
  visit('v-lipids', 'completed', '2026-10-12T08:30:00-05:00', 'Fasting lab draw', 'Dr. Samuel Okafor'),
  visit('v-cold', 'cancelled', '2026-09-28T15:00:00-05:00', 'Cough and congestion', 'Dr. Maya Chen'),
  visit('v-physical', 'completed', '2026-09-14T14:00:00-05:00', 'Sports physical', 'Dr. Maya Chen'),
];

/** Tuesday Oct 20, 9:40 AM: Alice checked in for the wellness visit at 9:22. */
export const STORY_NOW_IN_OFFICE = '2026-10-20T09:40:00-05:00';

/**
 * The same visits seen on the morning of the wellness visit: it is in progress (checked in), and
 * the video follow-up with Dr. Okafor has moved to 4:30 PM that day. Only for stories that show
 * the Today grouping; pair it with STORY_NOW_IN_OFFICE.
 */
export const visitDayVisits: Appointment[] = storyVisits.map((v): Appointment => {
  if (v.id === 'v-wellness') return { ...v, status: 'in-office', checkInTime: '2026-10-20T09:22:00-05:00' };
  if (v.id === 'v-bp-video') return { ...v, scheduledTime: '2026-10-20T16:30:00-05:00' };
  return v;
});

/**
 * Alice's prescriptions, as the API sends them, matching the home page: lisinopril runs out Fri
 * Oct 23 (30 tablets sent Sep 23), atorvastatin on Dec 2 (a 90-day supply), and a fluticasone
 * course from the cough visit that has ended. The atorvastatin order also appears from an older
 * encounter, as the API can repeat it; the page shows it once.
 */
export const storyMedications: PortalMedication[] = [
  {
    id: 'med-lisinopril',
    medication: 'Lisinopril',
    dosage: '10 mg oral once daily · Qty 30 · 2 refills',
    pharmacy: 'Riverbend Pharmacy',
    status: 'active',
    orderedAt: '2026-09-23T11:00:00-05:00',
    source: 'erx',
    runsOutAt: '2026-10-23',
    prescriber: 'Dr. Maya Chen',
  },
  {
    id: 'med-atorvastatin',
    medication: 'Atorvastatin',
    dosage: '20 mg oral nightly · Qty 90 · 3 refills',
    pharmacy: 'Riverbend Pharmacy',
    status: 'active',
    orderedAt: '2026-09-03T16:00:00-05:00',
    source: 'erx',
    runsOutAt: '2026-12-02',
    prescriber: 'Dr. Samuel Okafor',
  },
  {
    id: 'med-atorvastatin-old',
    medication: 'Atorvastatin',
    dosage: '20 mg oral nightly · Qty 90 · 3 refills',
    pharmacy: 'Riverbend Pharmacy',
    status: 'active',
    orderedAt: '2026-06-02T16:00:00-05:00',
    source: 'erx',
    runsOutAt: '2026-08-31',
    prescriber: 'Dr. Samuel Okafor',
  },
  {
    id: 'med-fluticasone',
    medication: 'Fluticasone nasal spray',
    dosage: '50 mcg nasal two sprays each nostril once daily · Qty 1 · 0 refills',
    pharmacy: 'Riverbend Pharmacy',
    status: 'completed',
    orderedAt: '2026-08-17T15:30:00-05:00',
    source: 'erx',
    prescriber: 'Dr. Maya Chen',
  },
];

/** Refill requests: the August lisinopril refill was approved and filled by the September order. */
export const storyRefills: RefillRequest[] = [
  {
    id: 'refill-lisinopril-aug',
    medication: 'Lisinopril',
    dosage: '10 mg',
    pharmacy: 'Riverbend Pharmacy',
    status: 'approved',
    requestedAt: '2026-08-20T09:00:00-05:00',
  },
];

/** The same, after Alice asked for this month's lisinopril refill on Sunday morning. */
export const storyRefillsRequested: RefillRequest[] = [
  ...storyRefills,
  {
    id: 'refill-lisinopril-oct',
    medication: 'Lisinopril',
    dosage: '10 mg oral once daily · Qty 30 · 2 refills',
    pharmacy: 'Riverbend Pharmacy',
    status: 'pending',
    requestedAt: '2026-10-18T09:12:00-05:00',
  },
];

const lab = (r: Omit<PortalLabResult, 'orderStatus'> & { orderStatus?: string }): PortalLabResult => ({
  orderStatus: 'resulted',
  ...r,
});

/**
 * Alice's lab results, newest first. Friday's lipid panel (LDL 142 mg/dL against a goal under 130)
 * is the one the home page and Dr. Okafor's message talk about; an April panel, an A1C and a TSH
 * came before it.
 */
export const storyLabResults: PortalLabResult[] = [
  lab({
    orderId: 'order-lipids',
    testName: 'Lipid panel',
    orderedAt: '2026-10-12T08:30:00-05:00',
    resultId: 'res-lipids',
    resultValue: '142',
    resultUnit: 'mg/dL',
    abnormal: true,
    resultedAt: '2026-10-16T10:20:00-05:00',
    providerName: 'Dr. Samuel Okafor',
    referenceHigh: 130,
  }),
  lab({
    orderId: 'order-tsh-aug',
    testName: 'TSH',
    orderedAt: '2026-08-11T09:00:00-05:00',
    resultId: 'res-tsh-aug',
    resultValue: '2.1',
    resultUnit: 'mIU/L',
    abnormal: false,
    resultedAt: '2026-08-12T15:10:00-05:00',
    providerName: 'Dr. Priya Raman',
    referenceLow: 0.4,
    referenceHigh: 4,
  }),
  lab({
    orderId: 'order-a1c',
    testName: 'Hemoglobin A1C',
    orderedAt: '2026-05-20T14:30:00-05:00',
    resultId: 'res-a1c',
    resultValue: '5.5',
    resultUnit: '%',
    abnormal: false,
    resultedAt: '2026-05-21T09:00:00-05:00',
    providerName: 'Dr. Priya Raman',
    referenceLow: 4,
    referenceHigh: 5.6,
  }),
  lab({
    orderId: 'order-lipids-apr',
    testName: 'Lipid panel',
    orderedAt: '2026-04-08T08:15:00-05:00',
    resultId: 'res-lipids-apr',
    resultValue: '151',
    resultUnit: 'mg/dL',
    abnormal: true,
    resultedAt: '2026-04-09T11:40:00-05:00',
    providerName: 'Dr. Maya Chen',
    referenceHigh: 130,
  }),
];

/** A thyroid panel Dr. Raman ordered on Wednesday for the November follow-up, not back yet. */
export const storyPendingLab: PortalLabResult = {
  orderId: 'order-thyroid',
  testName: 'Thyroid panel',
  orderStatus: 'ordered',
  orderedAt: '2026-10-14T13:50:00-05:00',
  abnormal: false,
  providerName: 'Dr. Priya Raman',
};

/** Dr. Okafor's note on the lipid panel: his reply in the lipid thread. */
export const lipidNote = {
  providerName: lipidThread.providerName,
  body: lipidThread.messages[1].body,
  at: lipidThread.messages[1].createdAt,
  threadId: lipidThread.id,
};
