import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import { colors } from '../../tokens/tokens';
import { Logo, LogoMark } from './Logo';

const meta = {
  title: 'Foundations/Logo',
  component: Logo,
  args: { size: 'md' },
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: colors.bg, padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof Logo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** On the evergreen hero surface: white wordmark. */
export const OnSign: Story = {
  name: 'On evergreen',
  args: { tone: 'sign' },
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: colors.primary, padding: 16, borderRadius: 20 }}>
        <Story />
      </View>
    ),
  ],
};

export const Sizes: Story = {
  render: () => (
    <View style={{ gap: 16 }}>
      <Logo size="sm" />
      <Logo size="md" />
      <Logo size="lg" />
      <Logo size="md" markOnly />
    </View>
  ),
};

/** The default: ink wordmark on the sage ground and on white. */
export const Ink: Story = {
  args: { tone: 'ink' },
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: colors.bgElevated, padding: 16 }}>
        <Story />
      </View>
    ),
  ],
};

/** The mark alone: 24pt and below draws the small mark (heavier strokes, one pulse peak). */
export const MarkSizes: Story = {
  name: 'Mark sizes',
  render: () => (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 16 }}>
      <LogoMark size={16} />
      <LogoMark size={24} />
      <LogoMark size={32} />
      <LogoMark size={48} />
      <LogoMark size={72} />
    </View>
  ),
};
