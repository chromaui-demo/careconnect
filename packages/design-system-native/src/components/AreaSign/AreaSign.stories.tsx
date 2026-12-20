import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import { AreaPictogram, AreaSign, CARE_AREAS, type CareArea } from './AreaSign';

const meta = {
  title: 'Components/AreaSign',
  component: AreaSign,
  args: { area: 'clinical', variant: 'tag', size: 'md' },
  argTypes: {
    area: { control: 'radio', options: Object.keys(CARE_AREAS) },
    variant: { control: 'radio', options: ['plate', 'tag'] },
    size: { control: 'radio', options: ['sm', 'md', 'lg'] },
  },
} satisfies Meta<typeof AreaSign>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Tag: Story = {};

export const Plate: Story = { args: { variant: 'plate', size: 'lg' } };

/** Every area of care at every size, matching the web AreaSign. */
export const AllAreas: Story = {
  render: (args) => (
    <View style={{ gap: 16 }}>
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <View key={size} style={{ gap: 10 }}>
          {(Object.keys(CARE_AREAS) as CareArea[]).map((area) => (
            <AreaSign key={area} {...args} area={area} size={size} />
          ))}
        </View>
      ))}
    </View>
  ),
};

/** Bare pictograms, including the direction arrow used on sign actions. */
export const Pictograms: Story = {
  render: () => (
    <View style={{ flexDirection: 'row', gap: 16 }}>
      {(['frontdesk', 'clinical', 'labs', 'billing', 'messages', 'arrow'] as const).map((p) => (
        <AreaPictogram key={p} area={p} size={28} />
      ))}
    </View>
  ),
};
