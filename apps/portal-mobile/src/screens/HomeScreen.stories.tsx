import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import {
  appointments,
  balanceDue,
  labResults,
  medicationsWithSupply,
  paperworkIncomplete,
  storyNow,
  threads,
} from './fixtures';
import { HomeScreen } from './HomeScreen';

const upcomingOnly = appointments.filter((a) => a.status === 'prebooked');
const pastOnly = appointments.filter((a) => a.status !== 'prebooked');

const meta = {
  title: 'Home/Screen',
  component: HomeScreen,
  // Entrances rest in place so every snapshot shows the settled screen.
  parameters: { layout: 'fullscreen', animate: false },
  args: {
    firstName: 'Alice',
    lastName: 'Smith',
    appointments,
    unreadMessages: 2,
    threads,
    labResults,
    paperwork: paperworkIncomplete,
    balance: balanceDue,
    medications: medicationsWithSupply,
    // No refill waiting, as on the portal's home.
    refillRequests: [],
    // A fixed clock: Sunday 18 October 2026, 2:05 PM, as in the portal's
    // stories. The countdown, the Today marker and the relative dates read the
    // same on every run.
    now: storyNow,
    onNavigate: () => {},
    onOpenVisit: () => {},
    onOpenThread: () => {},
    onCheckIn: () => {},
    onReschedule: () => {},
    onDirections: () => {},
    onRequestRefill: () => {},
    onPayBalance: () => {},
    onSignOut: () => {},
  },
} satisfies Meta<typeof HomeScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** First load: the hero, timeline and care team show placeholders. */
export const Loading: Story = { args: { appointments: undefined } };

/** The next visit is by video: "Join details", no directions, no paperwork. */
export const VirtualNextVisit: Story = {
  args: { appointments: [appointments[1], ...pastOnly], paperwork: null },
};

/** Nothing booked: the hero becomes a booking prompt; past results and bills still show on the timeline. */
export const NoUpcomingVisit: Story = { args: { appointments: pastOnly, paperwork: null } };

/** A new patient with nothing yet: booking prompt and the timeline's empty state; no care team strip. */
export const Empty: Story = {
  args: {
    appointments: [],
    threads: [],
    labResults: [],
    paperwork: null,
    balance: 0,
    medications: [],
    refillRequests: [],
    unreadMessages: 0,
  },
};

/** Patient arrived: the hero shows "Checked in" and the Today marker sits just before the visit. */
export const CheckedIn: Story = {
  args: {
    appointments: [{ ...upcomingOnly[0], status: 'in-office' }, ...upcomingOnly.slice(1), ...pastOnly],
    paperwork: null,
    // Tuesday 20 October, 9:20 AM: ten minutes before the wellness visit.
    now: new Date(2026, 9, 20, 9, 20).toISOString(),
  },
};

const longName = 'Dr. Samuel Okafor, MD, FACC, FSCAI';

/** Long names and places wrap: patient, clinician, reason and location. */
export const LongNames: Story = {
  args: {
    firstName: 'Maximiliana-Josephine',
    lastName: 'Van der Westhuizen-Okonkwo',
    appointments: appointments.map((a, i) =>
      i === 0
        ? {
            ...a,
            provider: longName,
            reasonForVisit: 'Follow-up on persistent lower back pain and physical therapy referral',
            location: 'Northside Clinic — Orthopedics, Building C, 3rd floor',
          }
        : a,
    ),
  },
};

/**
 * iPhone SE width (375pt) on any simulator: quick actions scroll sideways,
 * the hero's Reschedule and Directions share a row, timeline text wraps.
 */
export const SmallPhone: Story = {
  decorators: [
    (Story) => (
      <View style={{ flex: 1, width: 375, alignSelf: 'center' }}>
        <Story />
      </View>
    ),
  ],
};

/** At 2x text the hero's facts and actions stack and timeline rows wrap. */
export const LargeText: Story = { parameters: { fontScale: 2 } };

/**
 * Uses the real clock on purpose: the countdown, the Today marker and which
 * items sit above or below it change with the date the story is captured, so
 * a visual test flags it on a later day even when no code changed. It exists
 * to demonstrate how Chromatic surfaces time-dependent UI. Freeze it the way
 * the other stories do, by passing a fixed `now`.
 */
export const LiveClock: Story = { args: { now: undefined } };
