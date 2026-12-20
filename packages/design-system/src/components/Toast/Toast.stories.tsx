import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { Button } from '../Button';
import { ToastProvider, useToast, type ToastVariant } from './Toast';
import { figmaDesign } from '../../figma/links';

function ToastDemo() {
  const { push } = useToast();
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <Button onClick={() => push('Patient checked in', 'success')}>Success</Button>
      <Button variant="secondary" onClick={() => push('Lab result filed', 'info')}>
        Info
      </Button>
      <Button variant="ghost" onClick={() => push('Prior auth expiring', 'warning')}>
        Warning
      </Button>
      <Button variant="danger" onClick={() => push('Claim rejected', 'error')}>
        Error
      </Button>
    </div>
  );
}

// Trigger the toast explicitly so it stays available while the story is open.
function ToastTrigger({ variant, message }: { variant: ToastVariant; message: string }) {
  const { push } = useToast();
  return <Button onClick={() => push(message, variant)}>Show toast</Button>;
}

const meta: Meta = {
  title: 'Components/Toast',
  parameters: { design: figmaDesign('Components/Toast') },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <ToastProvider>
        <Story />
      </ToastProvider>
    ),
  ],
};
export default meta;
type Story = StoryObj;

export const Interactive: Story = { render: () => <ToastDemo /> };

export const Default: Story = {
  render: () => <ToastTrigger variant="info" message="Lab result filed" />,
};

export const Error: Story = {
  render: () => <ToastTrigger variant="error" message="Claim rejected" />,
};

// Interaction test: toasts stack in the live region as they are pushed.
export const StacksOnClick: Story = {
  render: () => <ToastDemo />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Success' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent('Patient checked in');
    await userEvent.click(canvas.getByRole('button', { name: 'Error' }));
    await waitFor(() => expect(canvas.getAllByRole('status')).toHaveLength(2));
    await expect(canvas.getAllByRole('status')[1]).toHaveTextContent('Claim rejected');
  },
};

/**
 * Every tone at rest. `initialToasts` renders them from the first frame and they never time out,
 * so the snapshot is deterministic; the entrance slide is a CSS animation Chromatic captures at its end.
 */
export const AllVariants: Story = {
  decorators: [
    (Story) => (
      <ToastProvider
        initialToasts={[
          { id: 'a', message: 'Lab result filed to Alice Smith’s chart', variant: 'info' },
          { id: 'b', message: 'Patient checked in', variant: 'success' },
          { id: 'c', message: 'Prior auth expiring in 3 days', variant: 'warning' },
          { id: 'd', message: 'Claim CLM-9014 rejected by payer', variant: 'error' },
        ]}
      >
        <Story />
      </ToastProvider>
    ),
  ],
  render: () => <div style={{ minHeight: 320 }} />,
};
