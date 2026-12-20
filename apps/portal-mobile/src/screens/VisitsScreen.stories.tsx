import type { Meta, StoryObj } from '@storybook/react-native';
import { appointments } from './fixtures';
import { VisitsScreen } from './VisitsScreen';

const meta = {
  title: 'Visits/List',
  component: VisitsScreen,
  parameters: { layout: 'fullscreen' },
  args: { appointments, onOpenVisit: () => {}, onBook: () => {}, patientName: 'Alice Smith' },
} satisfies Meta<typeof VisitsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const OnlyPast: Story = {
  args: { appointments: appointments.filter((a) => a.status === 'completed' || a.status === 'cancelled') },
};
export const NoVisits: Story = { args: { appointments: [] } };
export const Loading: Story = { args: { loading: true } };
export const LoadFailed: Story = { args: { appointments: [], error: 'Could not reach CareConnect. Pull to retry.' } };

/**
 * CC-105: at the largest accessibility text sizes (2x) each appointment card
 * stacks, the date tile above and the action full width below, so long text
 * wraps without hiding it. `fontScale` simulates the OS text-size setting.
 */
export const LargeText: Story = { parameters: { fontScale: 2 } };
