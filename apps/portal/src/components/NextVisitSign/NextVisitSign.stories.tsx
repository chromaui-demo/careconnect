import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { NextVisitSign } from './NextVisitSign';
import { freezeClockInChromatic } from '../../fixtures/liveClock';
import {
  STORY_NOW,
  STORY_NOW_VISIT_DAY,
  STORY_TIME_ZONE,
  videoVisit,
  wellnessPaperwork,
  wellnessVisit,
} from '../../fixtures/stories';

const meta = {
  title: 'Components/NextVisitSign',
  component: NextVisitSign,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'The home page hero: the next visit on an evergreen panel with the clinician’s portrait. The countdown is time-dependent: it reads the `now` prop, and every story here pins it (and the time zone) so snapshots never drift. `LiveClock` is the one exception.',
      },
    },
  },
  args: {
    appointment: wellnessVisit,
    paperwork: wellnessPaperwork,
    now: STORY_NOW,
    timeZone: STORY_TIME_ZONE,
    onViewVisit: fn(),
    onJoinVideo: fn(),
    onReschedule: fn(),
    onPaperwork: fn(),
    onBook: fn(),
    onMyVisits: fn(),
  },
} satisfies Meta<typeof NextVisitSign>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Two days out, one form still to fill in. */
export const InPerson: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Reschedule' }));
    await expect(args.onReschedule).toHaveBeenCalledWith(wellnessVisit.id);
    await userEvent.click(canvas.getByRole('button', { name: '3 of 4 done' }));
    await expect(args.onPaperwork).toHaveBeenCalledWith(wellnessVisit.id);
  },
};

/** The morning of the visit: the countdown goes live with a pulsing marker. */
export const VisitDay: Story = { args: { now: STORY_NOW_VISIT_DAY } };

/** A video visit today offers Join beside View visit. */
export const VideoVisitToday: Story = {
  args: { appointment: videoVisit, now: STORY_NOW_VISIT_DAY, paperwork: { completed: 4, total: 4 } },
};

/** With nothing booked the hero points to booking and My visits (CC-112 verification). */
export const NoUpcomingVisit: Story = {
  args: { appointment: null },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Book a visit/ }));
    await expect(args.onBook).toHaveBeenCalledOnce();
    await userEvent.click(canvas.getByRole('button', { name: 'My visits' }));
    await expect(args.onMyVisits).toHaveBeenCalledOnce();
  },
};

export const Loading: Story = { args: { appointment: null, loading: true } };

/** A clinician with no stand-in portrait gets an initials panel; long details wrap. */
export const LongDetails: Story = {
  args: {
    appointment: {
      ...wellnessVisit,
      reason: 'Follow-up for your annual wellness visit and care plan',
      provider: 'Dr. Maya Chen, MD, MPH, FAAFP',
      location: 'Northside Family Medicine and Preventive Care · Suite 200',
    },
  },
};

/**
 * Uses the real clock: no `now`, and a visit three hours from whenever the story loads, with a
 * countdown that re-reads the time every 30 seconds. In Chromatic, `freezeClockInChromatic` pins
 * `Date` to STORY_NOW so the snapshot stays the same from build to build; everywhere else the
 * clock is live.
 */
export const LiveClock: Story = {
  args: { now: undefined, timeZone: undefined },
  beforeEach: freezeClockInChromatic,
  render: (args) => {
    const start = new Date(Date.now() + (3 * 60 + 20) * 60_000);
    return (
      <NextVisitSign
        {...args}
        appointment={{
          ...wellnessVisit,
          dateTime: start.toISOString(),
          dateLabel: start.toLocaleDateString('en-US', { dateStyle: 'full' }),
          timeLabel: start.toLocaleTimeString('en-US', { timeStyle: 'short' }),
        }}
      />
    );
  },
};
