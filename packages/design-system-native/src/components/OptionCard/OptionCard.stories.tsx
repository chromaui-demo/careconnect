import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import { AreaSign } from '../AreaSign/AreaSign';
import { OptionCard } from './OptionCard';

const meta = {
  title: 'Components/OptionCard',
  component: OptionCard,
  args: {
    icon: 'calendar',
    title: 'Book appointment',
    description: 'Choose in-person or virtual care',
    onPress: () => {},
  },
} satisfies Meta<typeof OptionCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Tile: Story = {};

export const RadioGroup: Story = {
  render: () => (
    <View style={{ gap: 12 }}>
      <OptionCard role="radio" selected title="In person" description="Visit a clinic location" onPress={() => {}} />
      <OptionCard role="radio" title="Virtual" description="Video visit from home" onPress={() => {}} />
    </View>
  ),
};

/** A navigation tile led by an area of care's hue tile. */
export const WithAreaSign: Story = {
  render: () => (
    <View style={{ gap: 12 }}>
      <OptionCard
        icon={<AreaSign area="labs" size="md" />}
        title="Test results"
        description="Lab and imaging results from your visits"
        onPress={() => {}}
      />
      <OptionCard
        icon={<AreaSign area="billing" size="md" />}
        title="Billing"
        description="Statements and payments"
        onPress={() => {}}
      />
    </View>
  ),
};
