import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { Button } from './Button';
import { figmaDesign } from '../../figma/links';

const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  parameters: { design: figmaDesign('Components/Button') },
  component: Button,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'ghost', 'danger', 'accent'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = {
  args: { children: 'Check in patient', variant: 'primary' },
};

export const Secondary: Story = {
  args: { children: 'Cancel', variant: 'secondary' },
};

export const Ghost: Story = {
  args: { children: 'View details', variant: 'ghost' },
};

export const Accent: Story = {
  args: { children: 'Start encounter', variant: 'accent' },
};

export const Danger: Story = {
  args: { children: 'Cancel appointment', variant: 'danger' },
};

export const Loading: Story = {
  args: { children: 'Saving…', loading: true },
};

export const Hover: Story = {
  args: { children: 'Check in patient', variant: 'primary' },
  parameters: { pseudo: { hover: true } },
};

export const Disabled: Story = {
  args: { children: 'Check in patient', disabled: true },
};

export const Pressed: Story = {
  args: { children: 'Check in patient', variant: 'primary' },
  parameters: { pseudo: { active: true } },
};

export const FocusVisible: Story = {
  args: { children: 'Check in patient', variant: 'secondary' },
  parameters: { pseudo: { focusVisible: true } },
};

export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: '16px' }}>
      {(['lg', 'md', 'sm'] as const).map((size) => (
        <div key={size} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Button size={size} variant="primary">
            New walk-in
          </Button>
          <Button size={size} variant="secondary">
            Print day sheet
          </Button>
          <Button size={size} variant="ghost">
            View details
          </Button>
          <Button size={size} variant="accent">
            Pay balance
          </Button>
          <Button size={size} variant="danger">
            Cancel visit
          </Button>
          <Button size={size} variant="primary" loading>
            Saving…
          </Button>
          <Button size={size} variant="secondary" disabled>
            Unavailable
          </Button>
        </div>
      ))}
    </div>
  ),
};

export const FiresOnClick: Story = {
  args: { children: 'Check in patient', onClick: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Check in patient' }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const LoadingIgnoresClicks: Story = {
  args: { children: 'Saving…', loading: true, onClick: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Saving…' });
    await expect(button).toBeDisabled();
    await userEvent.click(button);
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};
