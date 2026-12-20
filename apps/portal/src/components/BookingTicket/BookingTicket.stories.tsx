import type { Meta, StoryObj } from '@storybook/react-vite';
import { BookingTicket } from './BookingTicket';
import { STORY_NOW, STORY_TIME_ZONE } from '../../fixtures/stories';

const meta = {
  title: 'Components/BookingTicket',
  component: BookingTicket,
  parameters: { layout: 'padded' },
  args: {
    scheduledTime: '2026-10-20T09:30:00-05:00',
    provider: 'Dr. Maya Chen',
    place: 'Northside Clinic · Suite 200',
    reason: 'Annual wellness visit',
    serviceMode: 'in-person',
    reference: 'A7K2-0931',
    now: STORY_NOW,
    timeZone: STORY_TIME_ZONE,
  },
} satisfies Meta<typeof BookingTicket>;
export default meta;
type Story = StoryObj<typeof meta>;

export const InPerson: Story = {};

export const VideoVisit: Story = {
  args: { serviceMode: 'virtual', place: 'Video visit', reason: 'Follow-up on blood pressure' },
};

export const LongDetails: Story = {
  args: {
    reason: 'Follow-up for your annual wellness visit and care plan',
    provider: 'Dr. Maya Chen, MD, MPH, FAAFP',
    place: 'Northside Family Medicine and Preventive Care · Suite 200',
  },
};

/**
 * Real clock: booked for tomorrow at the time the story loads, with no fixed `now`. The date,
 * time and countdown change from day to day, which is what Chromatic will flag. Pin `now` and
 * `scheduledTime` (as the other stories do) to freeze it.
 */
export const LiveClock: Story = {
  args: { now: undefined, timeZone: undefined },
  render: (args) => <BookingTicket {...args} scheduledTime={new Date(Date.now() + 26 * 3_600_000).toISOString()} />,
};
