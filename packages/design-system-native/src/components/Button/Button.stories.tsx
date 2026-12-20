import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import { colors } from '../../tokens/tokens';
import { Button } from './Button';

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'Book appointment', onPress: () => {} },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary' } };
/** The strong secondary: ink pill, e.g. "Pay now". */
export const Ink: Story = { args: { variant: 'ink', children: 'Pay now' } };
export const Accent: Story = { args: { variant: 'accent', children: 'Confirm appointment' } };
export const Ghost: Story = { args: { variant: 'ghost', children: 'Back' } };
export const Danger: Story = { args: { variant: 'danger', children: 'Cancel visit' } };
export const Loading: Story = { args: { loading: true } };
export const Disabled: Story = { args: { disabled: true } };
export const FullWidth: Story = { args: { fullWidth: true, size: 'lg', children: 'Sign in' } };

export const AllVariants: Story = {
  render: () => (
    <View style={{ gap: 12 }}>
      {(['primary', 'secondary', 'ink', 'accent', 'ghost', 'danger'] as const).map((v) => (
        <View key={v} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Button variant={v} size="sm">
            {v}
          </Button>
          <Button variant={v}>{v}</Button>
          <Button variant={v} size="lg">
            {v}
          </Button>
        </View>
      ))}
    </View>
  ),
};

/** The pair on the evergreen hero panel: a mint primary pill and an outlined pill. */
export const OnEvergreen: Story = {
  render: () => (
    <View style={{ flexDirection: 'row', gap: 10, padding: 20, borderRadius: 20, backgroundColor: colors.primary }}>
      <Button variant="mint">Visit details</Button>
      <Button variant="outlineInverse">Message</Button>
    </View>
  ),
};

/** At 2x text the label wraps and the button grows taller instead of clipping. */
export const LargeText: Story = {
  parameters: { fontScale: 2 },
  render: () => (
    <View style={{ gap: 12 }}>
      <Button fullWidth size="lg">
        Book appointment
      </Button>
      <Button variant="secondary" fullWidth>
        Manage visit
      </Button>
    </View>
  ),
};
