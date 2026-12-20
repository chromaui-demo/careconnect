import type { Meta, StoryObj } from '@storybook/react-native';
import { CareTeamStrip, careTeamFrom } from '../components/home/CareTeamStrip';
import { clinicianPhoto } from '../lib/photos';
import { appointments, storyNow, threads } from './fixtures';

const meta = {
  title: 'Home/Care team',
  component: CareTeamStrip,
  parameters: { animate: false },
  args: {
    // Built from the record against a fixed clock, so "Next visit" / "Seen" notes never shift.
    members: careTeamFrom(appointments, threads, storyNow),
    onMessage: () => {},
    onSeeAll: () => {},
  },
} satisfies Meta<typeof CareTeamStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Maya Chen, Samuel Okafor and Priya Raman with their stand-in photos. */
export const Default: Story = {};

/** Clinicians without a stand-in photo get initials on a hue tint; long names wrap to two lines. */
export const InitialsAndLongNames: Story = {
  args: {
    members: [
      { name: 'Dr. Maya Chen', photo: clinicianPhoto('Dr. Maya Chen'), note: 'Next visit Oct 20', threadId: 't-1' },
      { name: 'Dr. Samuel Okafor, MD, FACC, FSCAI', note: 'Seen Oct 14' },
      { name: 'Dr. Priya Raman', note: 'Next visit Nov 5' },
    ],
  },
};

export const LargeText: Story = { parameters: { fontScale: 2 } };

export const Loading: Story = { args: { members: [], loading: true } };
