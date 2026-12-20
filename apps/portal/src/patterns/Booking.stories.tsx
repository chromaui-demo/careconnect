import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactNode } from 'react';
import { expect, fn } from 'storybook/test';
import type { TimeSlot } from '@careconnect/api-client';
import { Button } from '@careconnect/design-system';
import { BookingReview } from '../components/BookingReview';
import { BookingTicket } from '../components/BookingTicket';
import { OptionPlates } from '../components/OptionPlates';
import { PortalPage } from '../components/PortalPage';
import { StepIndicator } from '../components/StepIndicator';
import { TimeSlotPicker } from '../components/TimeSlotPicker';
import { PortalShell } from '../layout/PortalShell';
import { STORY_NOW, STORY_TIME_ZONE, storySlots } from '../fixtures/stories';
import { PortalIcon } from '../components/PortalIcon';

/**
 * The booking flow, screen by screen, inside the real portal shell. Each screen is the component
 * its page renders, fed fixed data and a fixed clock; the pages in src/pages add routing and API.
 */
function Frame({ children }: { children: ReactNode }) {
  return (
    <PortalShell
      user={{ firstName: 'Alice', lastName: 'Smith' }}
      unread={2}
      activeItem="visits"
      showDemoChrome
      year={2026}
      theme="light"
      onToggleTheme={fn()}
      onSignOut={fn()}
    >
      {children}
    </PortalShell>
  );
}

function Actions({ next = 'Continue', disabled }: { next?: string; disabled?: boolean }) {
  return (
    <div className="portal-actions">
      <Button variant="ghost">Back</Button>
      <Button variant="primary" disabled={disabled}>
        {next}
      </Button>
    </div>
  );
}

function ChooseVisitTypeScreen() {
  const [mode, setMode] = useState('in-person');
  return (
    <Frame>
      <PortalPage lead={<StepIndicator step={1} />} title="How would you like to be seen?">
        <OptionPlates
          name="service-mode"
          legend="Visit type"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'in-person', label: 'In person', description: 'Visit a clinic location', area: 'frontdesk' },
            { value: 'virtual', label: 'Virtual', description: 'Video visit from home', area: 'clinical' },
          ]}
        />
        <Actions />
      </PortalPage>
    </Frame>
  );
}

const when = new Intl.DateTimeFormat('en-US', {
  timeZone: STORY_TIME_ZONE,
  weekday: 'long',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

function ChooseTimeScreen({ initial }: { initial?: string }) {
  const [selected, setSelected] = useState<TimeSlot | undefined>(storySlots.find((s) => s.id === initial));
  return (
    <Frame>
      <PortalPage lead={<StepIndicator step={2} />} title="Choose a time" subtitle="Pick any open time below.">
        <TimeSlotPicker
          slots={storySlots}
          selectedId={selected?.id}
          onSelect={setSelected}
          now={STORY_NOW}
          timeZone={STORY_TIME_ZONE}
        />
        <p role="status" className={`portal-selection${selected ? ' portal-selection--set' : ''}`}>
          {selected && (
            <>
              <PortalIcon name="check" />
              {`Selected: ${when.format(new Date(selected.startTime))} with ${selected.provider}`}
            </>
          )}
        </p>
        <Actions disabled={!selected} />
      </PortalPage>
    </Frame>
  );
}

function ReviewScreen({ error }: { error?: string }) {
  return (
    <Frame>
      <PortalPage
        lead={<StepIndicator step={4} />}
        title="Review your visit"
        subtitle="Check the details, then confirm."
      >
        <BookingReview
          serviceMode="in-person"
          place="Main Clinic"
          reason="Annual physical"
          slotTime="2026-10-20T09:30:00-05:00"
          patientName="Alice Smith"
          changeLinks={{ visit: '#visit', time: '#time', patient: '#patient' }}
          missing={[]}
          error={error ?? null}
          loading={false}
          onConfirm={fn()}
          onBack={fn()}
          onDismissError={fn()}
          timeZone={STORY_TIME_ZONE}
        />
      </PortalPage>
    </Frame>
  );
}

function ConfirmedScreen() {
  return (
    <Frame>
      <div className="portal-confirmation">
        <header className="portal-confirmation__head">
          <h1 className="portal-confirmation__title">Your visit is booked</h1>
          <p className="portal-confirmation__lede">
            Complete your intake paperwork before your visit so check-in is quick.
          </p>
        </header>
        <BookingTicket
          scheduledTime="2026-10-20T09:30:00-05:00"
          provider="Dr. Maya Chen"
          place="Main Clinic"
          reason="Annual physical"
          serviceMode="in-person"
          reference="A7K2-0931"
          now={STORY_NOW}
          timeZone={STORY_TIME_ZONE}
        />
        <div className="portal-actions portal-actions--center">
          <Button variant="secondary">Back to home</Button>
          <Button variant="secondary">View visit</Button>
          <Button variant="primary">Complete paperwork</Button>
        </div>
      </div>
    </Frame>
  );
}

const meta = {
  title: 'Patterns/Booking',
  tags: ['!manifest'],
  parameters: { layout: 'fullscreen' },
} satisfies Meta;
export default meta;
type Story = StoryObj;

export const ChooseVisitType: Story = { render: () => <ChooseVisitTypeScreen /> };

export const ChooseTime: Story = {
  render: () => <ChooseTimeScreen />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getAllByRole('button', { name: /11:00 AM/ })[0]);
    await expect(canvas.getByRole('status')).toHaveTextContent('Selected: Tuesday, Oct 20');
  },
};

export const TimeChosen: Story = { render: () => <ChooseTimeScreen initial="slot-2026-10-20-11:00" /> };

export const Review: Story = { render: () => <ReviewScreen /> };

/** CC-102: the booking request failed; the choices stay and the patient can retry. */
export const ReviewConfirmFailed: Story = {
  render: () => (
    <ReviewScreen error="We couldn’t confirm your booking. Your choices are saved here. Check your visits before trying again, or pick another time." />
  ),
};

export const Confirmed: Story = { render: () => <ConfirmedScreen /> };
