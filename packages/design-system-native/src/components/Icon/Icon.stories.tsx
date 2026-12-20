import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import { colors } from '../../tokens/tokens';
import { Text } from '../Text/Text';
import { ICON_NAMES, Icon } from './Icon';

const meta = {
  title: 'Foundations/Icon',
  component: Icon,
  args: { name: 'calendar', size: 24 },
  argTypes: { name: { control: 'select', options: ICON_NAMES } },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Single: Story = {};

/** The full set: 24px grid, 2px stroke, round caps and joins, like the area pictograms. */
export const AllIcons: Story = {
  render: () => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {ICON_NAMES.map((name) => (
        <View key={name} style={{ width: 76, alignItems: 'center', gap: 6 }}>
          <Icon name={name} size={24} color={colors.text} />
          <Text variant="caption" tone="secondary">
            {name}
          </Text>
        </View>
      ))}
    </View>
  ),
};
