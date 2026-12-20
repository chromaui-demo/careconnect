import type { Meta, StoryObj } from '@storybook/react-vite';
import { AreaSign, CARE_AREAS, type CareArea } from './AreaSign';

const meta = {
  title: 'Components/AreaSign',
  component: AreaSign,
  args: { area: 'clinical', variant: 'tag', size: 'md' },
  argTypes: {
    area: { control: 'inline-radio', options: Object.keys(CARE_AREAS) },
    variant: { control: 'inline-radio', options: ['plate', 'tag'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
} satisfies Meta<typeof AreaSign>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Tag: Story = {};

export const Plate: Story = { args: { variant: 'plate', size: 'lg' } };

/** Every area of care at every size, as a tile and as a tag. */
export const AllAreas: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 16 }}>
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <div key={size} style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
          {(Object.keys(CARE_AREAS) as CareArea[]).map((area) => (
            <AreaSign key={area} {...args} area={area} size={size} />
          ))}
        </div>
      ))}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        {(Object.keys(CARE_AREAS) as CareArea[]).map((area) => (
          <AreaSign key={area} area={area} variant="plate" size="md" />
        ))}
      </div>
    </div>
  ),
};
