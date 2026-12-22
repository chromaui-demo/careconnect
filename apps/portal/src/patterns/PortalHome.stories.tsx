import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, within } from 'storybook/test';
import { HomeView, type HomeViewProps } from '../components/HomeView';
import { PortalShell } from '../layout/PortalShell';
import {
  STORY_NOW,
  STORY_NOW_VISIT_DAY,
  STORY_TIME_ZONE,
  careTeam,
  homeSummary,
  videoVisit,
  wellnessPaperwork,
  wellnessVisit,
} from '../fixtures/stories';
import { settled } from '../stories/play-utils';
import { freezeClockInChromatic } from '../fixtures/liveClock';

/**
 * The signed-in home page inside the real portal shell, with fixed data and a fixed clock.
 * HomePage (src/pages) loads the same view from the API.
 */
function PortalHome(props: HomeViewProps & { theme?: 'light' | 'dark' }) {
  const { theme = 'light', ...view } = props;
  return (
    <PortalShell
      user={{ firstName: view.firstName ?? 'Alice', lastName: 'Smith' }}
      unread={view.summary.unread ?? 0}
      activeItem="home"
      showDemoChrome
      year={2026}
      theme={theme}
      onToggleTheme={fn()}
      onSignOut={fn()}
    >
      <HomeView {...view} />
    </PortalShell>
  );
}

const meta = {
  title: 'Patterns/Portal Home',
  component: PortalHome,
  tags: ['!manifest'],
  parameters: {
    layout: 'fullscreen',
    viewport: {
      options: {
        phone390: { name: 'Phone (390)', styles: { width: '390px', height: '844px' }, type: 'mobile' },
        tablet768: { name: 'Tablet (768)', styles: { width: '768px', height: '1024px' }, type: 'tablet' },
      },
    },
  },
  args: {
    firstName: 'Alice',
    nextVisit: wellnessVisit,
    paperwork: wellnessPaperwork,
    summary: homeSummary,
    careTeam,
    now: STORY_NOW,
    timeZone: STORY_TIME_ZONE,
    onViewVisit: fn(),
    onJoinVideo: fn(),
    onReschedule: fn(),
    onPaperwork: fn(),
    onCheckIn: fn(),
    onDirections: fn(),
    onBook: fn(),
    onMyVisits: fn(),
  },
} satisfies Meta<typeof PortalHome>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Sunday afternoon, two days before Alice's wellness visit. The lipid result from Friday sits
 * above the Today line; paperwork, the visit, a refill and the balance follow in date order.
 */
export const Default: Story = {
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    await settled(canvasElement);
    await expect(canvas.getByRole('heading', { level: 1, name: 'Hi Alice. Here’s what’s coming up.' })).toBeVisible();
    const timeline = within(canvas.getByRole('region', { name: 'Coming up' }));
    const titles = timeline.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    await expect(titles).toEqual([
      'Lipid panel results are in',
      'Finish your intake paperwork',
      'Annual wellness visit, 9:30 AM',
      'Lisinopril 10 mg runs out',
      '$45.00 due for your Sep 14 visit',
    ]);
    await expect(timeline.getByText('Today, Sun Oct 18')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Check in early' }));
    await expect(args.onCheckIn).toHaveBeenCalledWith(wellnessVisit.id);
    await userEvent.click(timeline.getByRole('button', { name: 'Annual wellness visit, 9:30 AM' }));
    await expect(args.onViewVisit).toHaveBeenCalledWith(wellnessVisit.id);
  },
};

/** First paint: the hero, the care team and the timeline are skeletons; quick actions already work. */
export const Loading: Story = {
  args: { nextVisit: null, nextVisitLoading: true, paperwork: null, summary: {}, careTeam: undefined },
};

/** Nothing booked: the hero offers booking and My visits; results, the refill and the bill remain. */
export const NoUpcomingVisit: Story = {
  args: { nextVisit: null, paperwork: null },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button', { name: 'Book a visit' })).toHaveLength(2);
    await expect(canvas.queryByText('Finish your intake paperwork')).toBeNull();
  },
};

/** No visit, results, refills or balance: the timeline shows Today and says the patient is caught up. */
export const EmptyTimeline: Story = {
  args: {
    nextVisit: null,
    paperwork: null,
    careTeam: [],
    summary: {
      unread: 0,
      latestMessage: null,
      latestResult: null,
      balance: 0,
      lastClaimAt: null,
      medications: [],
      resultsToReview: 0,
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await settled(canvasElement);
    await expect(canvas.getByRole('heading', { level: 1, name: 'Hi Alice. You’re all caught up.' })).toBeVisible();
  },
};

/**
 * Long names everywhere (CC-103): a long first name, a clinician without a stand-in portrait
 * (initials), a long clinic name, a long test and medication name, and a message from a different
 * doctor than the result, so both show.
 */
export const LongNames: Story = {
  args: {
    firstName: 'Maximiliana-Josefina',
    nextVisit: {
      ...wellnessVisit,
      reason: 'Comprehensive annual preventive wellness examination',
      provider: 'Dr. Maya Chen, MD, MPH, FAAFP',
      location: 'Northside Family Medicine and Preventive Care Center · Suite 200',
    },
    careTeam: [
      { name: 'Dr. Maya Chen, MD, MPH, FAAFP', role: 'Family medicine and preventive care' },
      { name: 'Dr. Samuel Okafor', role: 'Cardiology' },
      { name: 'Dr. Priya Raman', role: 'Endocrinology' },
    ],
    summary: {
      ...homeSummary,
      balance: 12345.67,
      latestResult: {
        orderId: 'order-cmp',
        testName: 'Comprehensive metabolic panel with estimated glomerular filtration rate',
        providerName: 'Dr. Priya Raman',
        resultedAt: '2026-10-15T09:00:00-05:00',
      },
      medications: [
        {
          id: 'm1',
          name: 'Hydrochlorothiazide and lisinopril combination',
          dosage: '12.5 mg / 20 mg',
          status: 'active',
          runsOutAt: '2026-10-22T12:00:00-05:00',
          refill: 'pending',
        },
      ],
    },
  },
};

export const Mobile: Story = { globals: { viewport: { value: 'phone390', isRotated: false } } };

export const Tablet: Story = { globals: { viewport: { value: 'tablet768', isRotated: false } } };

export const Dark: Story = { args: { theme: 'dark' }, globals: { theme: 'dark' } };

/** The morning of the visit: the hero counts down live and says "Check in"; paperwork is due now. */
export const VisitDay: Story = { args: { now: STORY_NOW_VISIT_DAY } };

/** A video visit today: Join video visit leads, and the paperwork is all done. */
export const VideoVisitToday: Story = {
  args: { now: STORY_NOW_VISIT_DAY, nextVisit: videoVisit, paperwork: { completed: 4, total: 4 } },
};

/**
 * Real clock, on purpose: no `now` or `timeZone`, and the visit, result and refill are placed
 * relative to the moment the story renders, so the countdown chip, the "Today" line's date and the
 * timeline's day labels follow the clock. In Chromatic, `freezeClockInChromatic` pins `Date` to
 * STORY_NOW so the snapshot stays the same from build to build; everywhere else the clock is live.
 */
export const LiveClock: Story = {
  args: { now: undefined, timeZone: undefined },
  beforeEach: freezeClockInChromatic,
  render: (args) => {
    const at = (hours: number) => new Date(Date.now() + hours * 3_600_000);
    const start = at(50);
    return (
      <PortalHome
        {...args}
        nextVisit={{
          ...wellnessVisit,
          dateTime: start.toISOString(),
          dateLabel: start.toLocaleDateString('en-US', { dateStyle: 'full' }),
          timeLabel: start.toLocaleTimeString('en-US', { timeStyle: 'short' }),
        }}
        summary={{
          ...homeSummary,
          latestMessage: homeSummary.latestMessage && { ...homeSummary.latestMessage, updatedAt: at(-2).toISOString() },
          latestResult: homeSummary.latestResult && { ...homeSummary.latestResult, resultedAt: at(-52).toISOString() },
          balanceDueAt: at(24 * 14).toISOString(),
          medications: [
            {
              id: 'med-lisinopril',
              name: 'Lisinopril',
              dosage: '10 mg',
              status: 'active',
              runsOutAt: at(24 * 5).toISOString(),
            },
          ],
        }}
      />
    );
  },
};
