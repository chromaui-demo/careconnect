import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn } from 'storybook/test';
import { OptionPlates } from './OptionPlates';

const meta = {
  title: 'Components/OptionPlates',
  component: OptionPlates,
  args: {
    name: 'service-mode',
    legend: 'Visit type',
    value: 'in-person',
    onChange: fn(),
    options: [
      { value: 'in-person', label: 'In person', description: 'Visit a clinic location', area: 'frontdesk' },
      { value: 'virtual', label: 'Virtual', description: 'Video visit from home', area: 'clinical' },
    ],
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <OptionPlates
        {...args}
        value={value}
        onChange={(v) => {
          setValue(v);
          args.onChange(v);
        }}
      />
    );
  },
} satisfies Meta<typeof OptionPlates>;
export default meta;
type Story = StoryObj<typeof meta>;

export const VisitType: Story = {};

export const ChooseWithArrowKeys: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const inPerson = canvas.getByRole('radio', { name: 'In person' });
    inPerson.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('radio', { name: 'Virtual' })).toBeChecked();
    await expect(args.onChange).toHaveBeenCalledWith('virtual');
  },
};
