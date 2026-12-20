import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import { Skeleton, SkeletonCard } from './Skeleton';

const meta = {
  title: 'Components/Skeleton',
  component: Skeleton,
  args: { width: '70%', height: 16 },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Line: Story = {};

/**
 * Card placeholders in the shape of appointment cards, used while visits load.
 * A soft light sweeps across each block; with motion off they are still.
 */
export const Cards: Story = {
  render: () => (
    <View style={{ gap: 10 }}>
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard plate={false} lines={2} />
    </View>
  ),
};
