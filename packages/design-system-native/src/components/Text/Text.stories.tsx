import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import { colors } from '../../tokens/tokens';
import { Text } from './Text';

const meta = {
  title: 'Foundations/Text',
  component: Text,
  args: { children: 'Your care, all in one place.' },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Body: Story = {};

export const Scale: Story = {
  render: () => (
    <View style={{ gap: 12 }}>
      <Text variant="display">Display</Text>
      <Text variant="title">Title</Text>
      <Text variant="heading">Heading</Text>
      <Text variant="body">Body — view test results and message your care team.</Text>
      <Text variant="caption" tone="secondary">
        Caption — secondary tone
      </Text>
      <Text variant="label" tone="secondary">
        Label
      </Text>
      <Text variant="sign">Emphasis · Annual physical</Text>
      <Text variant="figure">9:30</Text>
      <Text variant="mono">Confirmation CC-004182</Text>
    </View>
  ),
};

export const Tones: Story = {
  render: () => (
    <View style={{ gap: 8 }}>
      <Text tone="default">Default</Text>
      <Text tone="secondary">Secondary</Text>
      <Text tone="muted">Muted</Text>
      <Text tone="primary">Primary</Text>
      <Text tone="error">Error</Text>
      <Text tone="success">Success</Text>
      <View style={{ backgroundColor: colors.sign, padding: 12, gap: 4, borderRadius: 14 }}>
        <Text tone="sign">On ink</Text>
        <Text tone="signMuted">On ink, muted</Text>
      </View>
    </View>
  ),
};

/** Figtree carries everything in four weights; weight picks the matching face. */
export const Weights: Story = {
  render: () => (
    <View style={{ gap: 8 }}>
      {(['400', '500', '600', '700'] as const).map((w) => (
        <Text key={w} weight={w}>
          Figtree {w} · Annual physical with Dr. Maya Chen
        </Text>
      ))}
    </View>
  ),
};

/** Labels, emphasis and tabular figures for times, dates and amounts. */
export const SignAndFigures: Story = {
  name: 'Labels and figures',
  render: () => (
    <View style={{ gap: 12 }}>
      <Text variant="label" tone="secondary">
        Your next visit
      </Text>
      <Text variant="figure">Wed, Oct 14</Text>
      <Text variant="sign">9:30 AM · Annual physical</Text>
      <Text variant="figure">0123456789</Text>
      <Text variant="figure">1111111111</Text>
    </View>
  ),
};

/** Text at 2x, as with the largest accessibility text sizes on iOS and Android. */
export const LargeText: Story = {
  parameters: { fontScale: 2 },
  render: () => (
    <View style={{ gap: 12 }}>
      <Text variant="title">My visits</Text>
      <Text>Book visits, message your care team, and keep track of your care.</Text>
      <Text variant="label" tone="secondary">
        What do you need today?
      </Text>
    </View>
  ),
};
