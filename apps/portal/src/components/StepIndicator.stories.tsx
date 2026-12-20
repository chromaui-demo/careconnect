import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { StepIndicator } from './StepIndicator';

const meta = {
  title: 'Components/StepIndicator',
  component: StepIndicator,
  args: { step: 2 },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '48rem' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof StepIndicator>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Visit: Story = { args: { step: 1 } };
export const Time: Story = {
  args: { step: 2 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('navigation', { name: 'Booking progress' })).toBeVisible();
    await expect(canvas.getByText('Time').closest('li')).toHaveAttribute('aria-current', 'step');
  },
};
export const YourDetails: Story = { args: { step: 3 } };
export const Review: Story = { args: { step: 4 } };
