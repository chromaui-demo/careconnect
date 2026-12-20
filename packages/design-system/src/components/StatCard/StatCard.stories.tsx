import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatCard } from './StatCard';
import { figmaDesign } from '../../figma/links';

const meta: Meta<typeof StatCard> = { title: 'Clinical/StatCard', parameters: { design: figmaDesign('Clinical/StatCard') }, component: StatCard, tags: ['autodocs'] };
export default meta;
type Story = StoryObj<typeof StatCard>;

export const PatientsInQueue: Story = {
  args: {
    label: 'Patients in queue',
    value: 14,
    delta: '+3 vs yesterday',
    deltaTrend: 'up',
    sparkline: [9, 11, 10, 12, 13, 11, 14],
  },
};

export const OperationsMetrics: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
      <StatCard label="Checked in" value={28} delta="+12%" deltaTrend="up" sparkline={[19, 22, 21, 24, 23, 26, 28]} />
      <StatCard label="Avg wait" value="18m" delta="-4m" deltaTrend="down" sparkline={[24, 23, 25, 21, 20, 19, 18]} />
      <StatCard label="No-shows" value={3} delta="Same as avg" deltaTrend="neutral" />
      <StatCard
        label="Open encounters"
        value={9}
        delta="2 telemed"
        deltaTrend="neutral"
        sparkline={[7, 9, 8, 10, 9, 8, 9]}
      />
    </div>
  ),
};

/** The tracking-board row: the longest wait leads in coral, the rest are quiet white panels. */
export const TrackingBoardRow: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr 1fr', gap: 14 }}>
      <StatCard label="Longest wait" value="27 min" delta="Maria Gonzalez · Room 3, ready for provider" area="alert" />
      <StatCard label="In office" value={6} />
      <StatCard label="Still to arrive" value={9} />
      <StatCard label="Completed" value={14} />
    </div>
  ),
};

/** Each area of care tints its panel with its subtle hue; the sparkline takes the area's ink. */
export const Areas: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
      <StatCard label="Checked in" value={28} area="frontdesk" sparkline={[19, 22, 21, 24, 23, 26, 28]} />
      <StatCard label="Ready for provider" value={4} area="clinical" sparkline={[2, 3, 5, 4, 3, 5, 4]} />
      <StatCard label="Results to review" value={11} area="labs" sparkline={[6, 8, 9, 7, 10, 12, 11]} />
      <StatCard label="Claims to resubmit" value={5} area="billing" sparkline={[8, 7, 7, 6, 6, 5, 5]} />
      <StatCard label="Unread messages" value={2} area="messages" />
    </div>
  ),
};

export const InteractiveHover: Story = {
  args: { label: 'In office', value: 6, interactive: true },
  parameters: { pseudo: { hover: true } },
};
