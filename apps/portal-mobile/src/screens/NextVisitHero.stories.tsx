import type { Meta, StoryObj } from '@storybook/react-native';
import { NextVisitHero, NextVisitHeroSkeleton, NoVisitCard } from '../components/home/NextVisitHero';
import { clinicianPhoto } from '../lib/photos';
import { appointments, storyNow } from './fixtures';

const meta = {
  title: 'Home/Hero',
  component: NextVisitHero,
  // Motion off: the live dot rests and the countdown renders without a cross-fade.
  parameters: { animate: false },
  args: {
    visit: appointments[0],
    photo: clinicianPhoto(appointments[0].provider),
    // Fixed clock: two days before the visit.
    now: storyNow,
    onCheckIn: () => {},
    onReschedule: () => {},
    onDirections: () => {},
  },
} satisfies Meta<typeof NextVisitHero>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InPerson: Story = {};

/** Video visit: "Join details", no directions. */
export const Virtual: Story = {
  args: { visit: appointments[1], photo: clinicianPhoto(appointments[1].provider) },
};

/** A clinician without a stand-in photo: no photo band, their initials sit beside "With". */
export const NoPhoto: Story = {
  args: { visit: { ...appointments[0], provider: 'Dr. Priya Raman' }, photo: undefined },
};

/** Two hours out (Tuesday 20 October, 7:15 AM), the countdown switches to hours and minutes. */
export const LaterToday: Story = { args: { now: new Date(2026, 9, 20, 7, 15).toISOString() } };

/** Checked in: the pill and the primary action change. */
export const CheckedIn: Story = {
  args: { visit: { ...appointments[0], status: 'in-office' }, now: new Date(2026, 9, 20, 9, 25).toISOString() },
};

/** Long reason, clinician and place wrap inside the hero. */
export const LongContent: Story = {
  args: {
    visit: {
      ...appointments[0],
      provider: 'Dr. Samuel Okafor, MD, FACC, FSCAI',
      reasonForVisit: 'Follow-up on persistent lower back pain and physical therapy referral',
      location: 'Northside Clinic — Orthopedics, Building C, 3rd floor',
    },
    photo: undefined,
  },
};

/** At 2x text the facts and actions stack. */
export const LargeText: Story = { parameters: { fontScale: 2 } };

/** Placeholder during the first load. */
export const Loading: Story = { render: () => <NextVisitHeroSkeleton /> };

/** Nothing booked: the hero's place becomes a booking prompt. */
export const NothingBooked: Story = { render: () => <NoVisitCard onBook={() => {}} /> };
