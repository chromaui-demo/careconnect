import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { expect, fn, within } from 'storybook/test';
import { Alert, Button, PageContainer, Textarea } from '@careconnect/design-system';
import { BillingSummary, ClaimsTable, PaymentsTable } from '../components/Billing';
import { MedicationsOverview } from '../components/MedicationsOverview';
import { MessageThread } from '../components/MessageThread';
import { PortalPage } from '../components/PortalPage';
import { ResultsOverview, type ResultNote } from '../components/ResultsOverview';
import { VisitsOverview } from '../components/VisitsOverview';
import { PortalShell } from '../layout/PortalShell';
import {
  STORY_NOW,
  STORY_NOW_IN_OFFICE,
  STORY_TIME_ZONE,
  billingSummary,
  lipidNote,
  lipidThread,
  storyLabResults,
  storyMedications,
  storyPendingLab,
  storyRefills,
  storyRefillsRequested,
  storyVisits,
  visitDayVisits,
} from '../fixtures/stories';
import { settled } from '../stories/play-utils';

/**
 * Signed-in pages inside the real portal shell, built from the same components their pages
 * render (src/pages adds routing and the API), with fixed data.
 */
function Frame({
  active,
  theme = 'light',
  children,
}: {
  active: string;
  theme?: 'light' | 'dark';
  children: ReactNode;
}) {
  return (
    <PortalShell
      user={{ firstName: 'Alice', lastName: 'Smith' }}
      unread={2}
      activeItem={active}
      showDemoChrome
      year={2026}
      theme={theme}
      onToggleTheme={fn()}
      onSignOut={fn()}
    >
      {children}
    </PortalShell>
  );
}

function BillsScreen({ balance = billingSummary.balance }: { balance?: number }) {
  const billing = { ...billingSummary, balance };
  return (
    <Frame active="bills">
      <PortalPage title="Billing" subtitle="Your balance, claims and payments.">
        <BillingSummary balance={balance} openClaims={2} onPay={fn()} />
        {balance > 0 && (
          <Alert variant="info">
            Demo payments are simulated — no real card is charged. Payments update your account balance immediately.
          </Alert>
        )}
        <h2 className="portal-section-title">Claims</h2>
        <ClaimsTable billing={billing} timeZone={STORY_TIME_ZONE} />
        <h2 className="portal-section-title">Payment history</h2>
        <PaymentsTable billing={billing} timeZone={STORY_TIME_ZONE} />
      </PortalPage>
    </Frame>
  );
}

function ConversationScreen() {
  return (
    <Frame active="messages">
      <PortalPage
        breadcrumbs={[{ label: 'Messages', href: '/messages' }, { label: lipidThread.subject }]}
        title={lipidThread.subject}
        subtitle={`With ${lipidThread.providerName}`}
      >
        <MessageThread
          providerName={lipidThread.providerName}
          messages={lipidThread.messages}
          timeZone={STORY_TIME_ZONE}
        />
        <div className="portal-form portal-reply">
          <Textarea label="Reply" rows={4} value="" onChange={fn()} fullWidth />
          <div className="portal-actions">
            <Button variant="ghost">Back to inbox</Button>
            <Button variant="primary" disabled>
              Send reply
            </Button>
          </div>
        </div>
      </PortalPage>
    </Frame>
  );
}

function VisitsScreen({
  visits = storyVisits,
  now = STORY_NOW,
  theme,
}: {
  visits?: typeof storyVisits;
  now?: string;
  theme?: 'light' | 'dark';
}) {
  // Same composition as src/pages/MyVisitsPage: the overview carries the page's headline.
  return (
    <Frame active="visits" theme={theme}>
      <PageContainer as="div">
        <VisitsOverview
          appointments={visits}
          now={now}
          timeZone={STORY_TIME_ZONE}
          onViewVisit={fn()}
          onManageVisit={fn()}
          onReschedule={fn()}
          onCheckIn={fn()}
          onDirections={fn()}
          onJoinVideo={fn()}
          onBook={fn()}
        />
      </PageContainer>
    </Frame>
  );
}

/** Spies shared by the screens below, so play functions can check what an action was given. */
const requestRefill = fn().mockName('onRequestRefill');
const messageClinician = fn().mockName('onMessage');

function MedicationsScreen({
  medications = storyMedications,
  refills = storyRefills,
  theme,
}: {
  medications?: typeof storyMedications;
  refills?: typeof storyRefills;
  theme?: 'light' | 'dark';
}) {
  // Same composition as src/pages/MedicationsPage: the overview carries the page's headline.
  return (
    <Frame active="medications" theme={theme}>
      <PageContainer as="div">
        <MedicationsOverview
          medications={medications}
          refills={refills}
          now={STORY_NOW}
          timeZone={STORY_TIME_ZONE}
          onRequestRefill={requestRefill}
          onRefillForm={fn()}
        />
      </PageContainer>
    </Frame>
  );
}

function ResultsScreen({
  results = storyLabResults,
  note = lipidNote,
  theme,
}: {
  results?: typeof storyLabResults;
  note?: ResultNote | null;
  theme?: 'light' | 'dark';
}) {
  // Same composition as src/pages/TestResultsPage.
  return (
    <Frame active="results" theme={theme}>
      <PageContainer as="div">
        <ResultsOverview
          results={results}
          note={note}
          now={STORY_NOW}
          timeZone={STORY_TIME_ZONE}
          onViewResult={fn()}
          onMessage={messageClinician}
        />
      </PageContainer>
    </Frame>
  );
}

const meta = {
  title: 'Patterns/Portal Pages',
  tags: ['!manifest'],
  parameters: { layout: 'fullscreen' },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Bills: Story = {
  render: () => <BillsScreen />,
  play: async ({ canvas, canvasElement }) => {
    await settled(canvasElement);
    await expect(canvas.getByText('$45.00')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Pay balance' })).toBeVisible();
  },
};

export const BillsPaidUp: Story = { render: () => <BillsScreen balance={0} /> };

export const BillsMobile: Story = {
  render: () => <BillsScreen />,
  globals: { viewport: { value: 'mobile', isRotated: false } },
};

export const Conversation: Story = { render: () => <ConversationScreen /> };

export const ConversationMobile: Story = {
  render: () => <ConversationScreen />,
  globals: { viewport: { value: 'mobile', isRotated: false } },
};

/** A group on the page, found by its heading (each group is a labelled region). */
const region = (canvas: { getByRole: (role: string, opts: { name: string }) => HTMLElement }, name: string) =>
  within(canvas.getByRole('region', { name }));

/**
 * My visits on the morning of the wellness visit (Tue Oct 20, 9:40 AM, fixed clock). Alice is
 * checked in, so the headline says so and the wellness visit leads under Today on the evergreen
 * panel, with the video visit later today as a row beneath it; only visits on later days that she
 * has not arrived for are under Coming up. Past visits stay a table.
 */
export const MyVisits: Story = {
  render: () => <VisitsScreen visits={visitDayVisits} now={STORY_NOW_IN_OFFICE} />,
  play: async ({ canvas, canvasElement }) => {
    await settled(canvasElement);
    await expect(
      canvas.getByRole('heading', {
        level: 1,
        name: /^You’re checked in for your 9:30\sAM visit with Dr\. Maya Chen\.$/,
      }),
    ).toBeVisible();
    const today = region(canvas, 'Today');
    await expect(today.getByText('Annual wellness visit', { selector: '.portal-next__reason' })).toBeVisible();
    await expect(today.getByText('You’re checked in')).toBeVisible();
    await expect(today.getByText('Follow-up on blood pressure')).toBeVisible();
    const comingUp = region(canvas, 'Coming up');
    await expect(comingUp.queryByText('Annual wellness visit')).toBeNull();
    await expect(comingUp.getByText('Thyroid follow-up')).toBeVisible();
    const past = region(canvas, 'Past visits');
    await expect(past.getByRole('table')).toBeVisible();
    await expect(past.getAllByRole('row')).toHaveLength(5);
  },
};

/**
 * Sunday afternoon, two days before the wellness visit: nothing today, so there is no Today group.
 * The wellness visit leads on the panel and the rest are under Coming up.
 */
export const MyVisitsNothingToday: Story = {
  render: () => <VisitsScreen />,
  play: async ({ canvas, canvasElement }) => {
    await settled(canvasElement);
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Your next visit is Tue, Oct 20 with Dr. Maya Chen.' }),
    ).toBeVisible();
    await expect(canvas.queryByRole('region', { name: 'Today' })).toBeNull();
    const next = within(canvas.getByRole('region', { name: /^Your next visit/ }));
    await expect(next.getByText('Annual wellness visit', { selector: '.portal-next__reason' })).toBeVisible();
    const comingUp = region(canvas, 'Coming up');
    await expect(comingUp.queryByText('Annual wellness visit')).toBeNull();
    await expect(comingUp.getByText('Follow-up on blood pressure')).toBeVisible();
    await expect(comingUp.getByText('Thyroid follow-up')).toBeVisible();
  },
};

export const MyVisitsMobile: Story = {
  render: () => <VisitsScreen />,
  globals: { viewport: { value: 'mobile', isRotated: false } },
};

/** Nothing upcoming: the headline says so and Book a visit becomes the page's one primary action. */
export const MyVisitsEmpty: Story = {
  render: () => <VisitsScreen visits={storyVisits.filter((v) => v.status !== 'prebooked')} />,
  play: async ({ canvas, canvasElement }) => {
    await settled(canvasElement);
    await expect(canvas.getByRole('heading', { level: 1, name: /^Nothing booked yet\./ })).toBeVisible();
    await expect(canvas.queryByRole('region', { name: 'Coming up' })).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Book a visit' })).toBeVisible();
    await expect(region(canvas, 'Past visits').getByText('Sports physical')).toBeVisible();
  },
};

export const MyVisitsDark: Story = {
  render: () => <VisitsScreen visits={visitDayVisits} now={STORY_NOW_IN_OFFICE} theme="dark" />,
  globals: { theme: 'dark' },
};

/**
 * Medications on Sunday Oct 18: lisinopril runs out Friday, so it leads in the labs (amber) wash
 * with Request refill; atorvastatin follows as a row; the finished fluticasone course is folded
 * under Past medications. The repeated atorvastatin order shows once.
 */
export const Medications: Story = {
  render: () => <MedicationsScreen />,
  play: async ({ canvas, canvasElement }) => {
    await settled(canvasElement);
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'You take 2 medications. Lisinopril runs out Fri, Oct 23.' }),
    ).toBeVisible();
    const lead = region(canvas, 'Lisinopril 10 mg');
    await expect(lead.getByText('Runs out in 5 days')).toBeVisible();
    await expect(lead.getByText('Dr. Maya Chen')).toBeVisible();
    await expect(lead.getByRole('button', { name: 'Request refill for Lisinopril' })).toBeVisible();
    const also = region(canvas, 'Also taking');
    await expect(also.getAllByRole('listitem')).toHaveLength(1);
    await expect(also.getByText('Dr. Samuel Okafor')).toBeVisible();
    await expect(canvas.getByText('Fluticasone nasal spray')).not.toBeVisible();
  },
};

/** Request refill sends the request; the lead card's button is busy until it settles. */
export const MedicationsRequestRefill: Story = {
  render: () => <MedicationsScreen />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await settled(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Request refill for Lisinopril' }));
    await expect(requestRefill).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'med-lisinopril', medication: 'Lisinopril' }),
    );
    await expect(canvas.getByRole('button', { name: 'Request refill for Lisinopril' })).toBeEnabled();
  },
};

/** After Alice asked for the lisinopril refill: the lead card shows the request in place of the button. */
export const MedicationsRefillRequested: Story = {
  render: () => <MedicationsScreen refills={storyRefillsRequested} />,
  play: async ({ canvas, canvasElement }) => {
    await settled(canvasElement);
    await expect(
      canvas.getByRole('heading', {
        level: 1,
        name: 'You take 2 medications. Your lisinopril refill is with Dr. Chen.',
      }),
    ).toBeVisible();
    const lead = region(canvas, 'Lisinopril 10 mg');
    await expect(lead.getByText('Refill requested')).toBeVisible();
    await expect(lead.queryByRole('button', { name: /Request refill/ })).toBeNull();
  },
};

export const MedicationsEmpty: Story = {
  render: () => <MedicationsScreen medications={[]} refills={[]} />,
  play: async ({ canvas, canvasElement }) => {
    await settled(canvasElement);
    await expect(canvas.getByRole('heading', { level: 1, name: /^No medications on file\./ })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: /Request refill/ })).toBeNull();
  },
};

export const MedicationsMobile: Story = {
  render: () => <MedicationsScreen />,
  globals: { viewport: { value: 'mobile', isRotated: false } },
};

export const MedicationsDark: Story = {
  render: () => <MedicationsScreen refills={storyRefillsRequested} theme="dark" />,
  globals: { theme: 'dark' },
};

/**
 * Results on Sunday Oct 18: Friday's lipid panel leads with LDL 142 mg/dL above its range (amber,
 * labelled), Dr. Okafor's note beside it and Message Dr. Okafor; older results follow by test.
 */
export const Results: Story = {
  render: () => <ResultsScreen />,
  play: async ({ canvas, canvasElement }) => {
    await settled(canvasElement);
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Your lipid panel is back. Dr. Okafor added a note.' }),
    ).toBeVisible();
    const lead = region(canvas, 'Lipid panel');
    await expect(lead.getByText('Above range')).toBeVisible();
    await expect(lead.getByText('Range: under 130 mg/dL')).toBeVisible();
    await expect(lead.getByText(/Let’s talk through the LDL number on Tuesday/)).toBeVisible();
    const earlier = region(canvas, 'Earlier results');
    await expect(earlier.getByRole('heading', { level: 3, name: 'Lipid panel' })).toBeVisible();
    await expect(earlier.getByText('151 mg/dL')).toBeVisible();
    await expect(earlier.getAllByText('In range')).toHaveLength(2);
    await expect(canvas.queryByRole('region', { name: 'Not back yet' })).toBeNull();
  },
};

/** Message Dr. Okafor answers in the thread his note came from. */
export const ResultsMessageClinician: Story = {
  render: () => <ResultsScreen />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await settled(canvasElement);
    await userEvent.click(region(canvas, 'Lipid panel').getByRole('button', { name: 'Message Dr. Okafor' }));
    await expect(messageClinician).toHaveBeenLastCalledWith({
      providerName: 'Dr. Samuel Okafor',
      threadId: 'thread-lipids',
      testName: 'Lipid panel',
    });
  },
};

/** A thyroid panel ordered on Wednesday is still at the lab: it shows as ordered, not back yet. */
export const ResultsPending: Story = {
  render: () => <ResultsScreen results={[...storyLabResults, storyPendingLab]} />,
  play: async ({ canvas, canvasElement }) => {
    await settled(canvasElement);
    const pending = region(canvas, 'Not back yet');
    await expect(pending.getByText('Thyroid panel')).toBeVisible();
    await expect(pending.getByText('Ordered, not back yet')).toBeVisible();
  },
};

export const ResultsEmpty: Story = {
  render: () => <ResultsScreen results={[]} note={null} />,
  play: async ({ canvas, canvasElement }) => {
    await settled(canvasElement);
    await expect(canvas.getByRole('heading', { level: 1, name: /^No results yet\./ })).toBeVisible();
  },
};

export const ResultsMobile: Story = {
  render: () => <ResultsScreen results={[...storyLabResults, storyPendingLab]} />,
  globals: { viewport: { value: 'mobile', isRotated: false } },
};

export const ResultsDark: Story = {
  render: () => <ResultsScreen results={[...storyLabResults, storyPendingLab]} theme="dark" />,
  globals: { theme: 'dark' },
};
