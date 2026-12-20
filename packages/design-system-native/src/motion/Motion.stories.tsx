import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '../components/Button/Button';
import { Card } from '../components/Card/Card';
import { Text } from '../components/Text/Text';
import { colors } from '../tokens/tokens';
import { LiveDot, Reveal, SwapText } from './Motion';
import { MotionProvider } from './MotionProvider';

const meta = {
  title: 'Foundations/Motion',
  component: Reveal,
} satisfies Meta<typeof Reveal>;

export default meta;
type Story = StoryObj<typeof meta>;

const CARDS = ['Your next visit', 'Messages', 'Balance due', 'Medications'];

/** Entrance: each card fades up 12px, 50ms after the one before (440ms ease-out). Ends fully visible. */
export const StaggeredEntrance: Story = {
  args: { children: null },
  render: () => (
    <View style={{ gap: 12 }}>
      {CARDS.map((title, i) => (
        <Reveal key={title} index={i}>
          <Card>
            <Text variant="heading">{title}</Text>
          </Card>
        </Reveal>
      ))}
    </View>
  ),
};

/** The same cards with motion off (OS Reduce Motion, or MotionProvider animate={false}): they render in place. */
export const ReducedMotion: Story = {
  args: { children: null },
  render: () => (
    <MotionProvider animate={false}>
      <View style={{ gap: 12 }}>
        {CARDS.map((title, i) => (
          <Reveal key={title} index={i}>
            <Card>
              <Text variant="heading">{title}</Text>
            </Card>
          </Reveal>
        ))}
      </View>
    </MotionProvider>
  ),
};

/** Live signals pulse; press any button or pressable card to feel the 0.97 press scale. */
export const LiveAndPress: Story = {
  args: { children: null },
  render: () => (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <LiveDot color={colors.success} />
        <Text>Dr. Chen is ready for you</Text>
      </View>
      <Button>Press me</Button>
      <Card onPress={() => {}} accessibilityLabel="Pressable card">
        <Text>Pressable card</Text>
      </Card>
    </View>
  ),
};

function Countdown() {
  const [n, setN] = useState(3);
  const label = n === 0 ? 'Today' : `In ${n} day${n === 1 ? '' : 's'}`;
  return (
    <View style={{ gap: 12, alignItems: 'flex-start' }}>
      <SwapText value={label}>
        <Text variant="figure">{label}</Text>
      </SwapText>
      <Button variant="secondary" size="sm" onPress={() => setN((v) => (v === 0 ? 3 : v - 1))}>
        Next day
      </Button>
    </View>
  );
}

/** State: changed text cross-fades into place. Press "Next day" to step the countdown. */
export const ChangingText: Story = {
  args: { children: null },
  render: () => <Countdown />,
};
