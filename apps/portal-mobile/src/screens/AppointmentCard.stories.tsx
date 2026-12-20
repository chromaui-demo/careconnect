import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import { AppointmentCard } from '../components/AppointmentCard';
import { appointments } from './fixtures';

const meta = {
  title: 'Visits/AppointmentCard',
  component: AppointmentCard,
  args: { appointment: appointments[0], onOpen: () => {} },
} satisfies Meta<typeof AppointmentCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Upcoming: Story = {};
export const Virtual: Story = { args: { appointment: appointments[1] } };
export const Completed: Story = { args: { appointment: appointments[2] } };
export const Cancelled: Story = { args: { appointment: appointments[3] } };

/** In office: the sky clinical pill with its pulsing live dot. */
export const InOffice: Story = { args: { appointment: { ...appointments[0], status: 'in-office' } } };

const longVisit = {
  ...appointments[0],
  reasonForVisit: 'Follow-up on persistent lower back pain and physical therapy referral',
  provider: 'Dr. Samuel Okafor, MD, FACC, FSCAI',
  location: 'Northside Clinic — Orthopedics, Building C, 3rd floor',
};

/** Long reason, clinician and location wrap; the action stays on the card. */
export const LongDetails: Story = { args: { appointment: longVisit } };

/**
 * CC-105: at 2x text (iOS AX sizes, Android's largest font scale) the card
 * stacks and the action goes full width below the wrapped text.
 */
export const LargeText: Story = { args: { appointment: longVisit }, parameters: { fontScale: 2 } };

/** At 1.5x text, just above the stacking threshold. */
export const LargeTextList: Story = {
  parameters: { fontScale: 1.5 },
  render: () => (
    <View style={{ gap: 10 }}>
      <AppointmentCard appointment={appointments[0]} onOpen={() => {}} />
      <AppointmentCard appointment={appointments[1]} onOpen={() => {}} />
    </View>
  ),
};
