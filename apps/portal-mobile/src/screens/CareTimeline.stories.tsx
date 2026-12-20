import type { Meta, StoryObj } from '@storybook/react-native';
import { ScrollView } from 'react-native';
import { CareTimeline } from '../components/home/CareTimeline';
import { buildTimeline } from '../lib/homeTimeline';
import {
  appointments,
  balanceDue,
  labResults,
  medicationsWithSupply,
  paperworkIncomplete,
  refillRequests,
  storyNow,
  threads,
} from './fixtures';

const full = {
  appointments,
  labResults,
  threads,
  paperwork: paperworkIncomplete,
  medications: medicationsWithSupply,
  balance: balanceDue,
};

const meta = {
  title: 'Home/Timeline',
  component: CareTimeline,
  // Rows rest in place and the Today dot is still, so snapshots are settled.
  parameters: { animate: false },
  decorators: [
    (Story) => (
      <ScrollView>
        <Story />
      </ScrollView>
    ),
  ],
  args: {
    // Fixed clock (Sun 18 Oct 2026, 2:05 PM, as in the portal): entries are built and the Today
    // marker is placed against the same `now`.
    now: storyNow,
    entries: buildTimeline(full, storyNow),
    onAction: () => {},
  },
} satisfies Meta<typeof CareTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The lipid result with Dr. Okafor's note above Today; paperwork, a balance, visits and Lisinopril's run-out reminder below. */
export const Default: Story = {};

/** A refill request from Saturday waits on the care team, above Today beside the result. */
export const RefillRequested: Story = {
  args: { entries: buildTimeline({ ...full, refillRequests }, storyNow) },
};

/** Nothing has happened yet: the Today marker leads. */
export const TodayFirst: Story = {
  args: { entries: buildTimeline({ ...full, labResults: [] }, storyNow) },
};

/** A week later (Sun 25 Oct) the wellness visit is done and the video follow-up leads below Today. */
export const AWeekLater: Story = {
  args: (() => {
    const now = new Date(2026, 9, 25, 10, 0).toISOString();
    const moved = appointments.map((a) => (a.id === 'a-1' ? { ...a, status: 'completed' as const } : a));
    return { now, entries: buildTimeline({ ...full, appointments: moved, paperwork: null }, now) };
  })(),
};

/** A result without a note from the clinician: no quote and no pill. */
export const ResultWithoutNote: Story = {
  args: { entries: buildTimeline({ ...full, threads: [] }, storyNow) },
};

/** Long titles and details wrap beside the rail. */
export const LongContent: Story = {
  args: {
    entries: buildTimeline(
      {
        ...full,
        labResults: [{ ...labResults[0], testName: 'Comprehensive metabolic panel with estimated GFR' }],
        appointments: [
          {
            ...appointments[0],
            provider: 'Dr. Samuel Okafor, MD, FACC, FSCAI',
            reasonForVisit: 'Follow-up on persistent lower back pain and physical therapy referral',
            location: 'Northside Clinic — Orthopedics, Building C, 3rd floor',
          },
        ],
      },
      storyNow,
    ),
  },
};

export const LargeText: Story = { parameters: { fontScale: 2 } };

export const Loading: Story = { args: { entries: [], loading: true } };

/** Nothing to show: the empty state explains what will appear. */
export const Empty: Story = { args: { entries: [] } };
