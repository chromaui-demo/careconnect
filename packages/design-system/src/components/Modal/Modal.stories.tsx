import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { Modal } from './Modal';
import { Button } from '../Button';
import { figmaDesign } from '../../figma/links';

const meta: Meta<typeof Modal> = { title: 'Components/Modal', parameters: { design: figmaDesign('Components/Modal') }, component: Modal, tags: ['autodocs'] };
export default meta;
type Story = StoryObj<typeof Modal>;

export const ConfirmDischarge: Story = {
  render: function Render() {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open modal</Button>
        <Modal
          open={open}
          title="Discharge patient?"
          confirmLabel="Discharge"
          onConfirm={() => setOpen(false)}
          onClose={() => setOpen(false)}
        >
          This will finalize the encounter, generate AVS documents, and close the visit in the queue.
        </Modal>
      </>
    );
  },
};

export const CancelThenReopen: Story = {
  ...ConfirmDischarge,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('dialog', { name: 'Discharge patient?' })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Open modal' }));
    await expect(canvas.getByRole('dialog', { name: 'Discharge patient?' })).toBeInTheDocument();
  },
};

export const CloseButtonDismisses: Story = {
  ...ConfirmDischarge,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
  },
};

export const ConfirmCallsHandler: Story = {
  args: {
    open: true,
    title: 'Discharge patient?',
    confirmLabel: 'Discharge',
    children: 'This will finalize the encounter, generate AVS documents, and close the visit in the queue.',
    onConfirm: fn(),
    onClose: fn(),
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Discharge' }));
    await expect(args.onConfirm).toHaveBeenCalledOnce();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

export const EscapeClosesAndReturnsFocus: Story = {
  ...ConfirmDischarge,
  play: async ({ canvas, userEvent }) => {
    await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Open modal' }));
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('button', { name: 'Open modal' })).toHaveFocus();
  },
};

export const UnsavedInputAsksBeforeDiscarding: Story = {
  render: function Render() {
    const [open, setOpen] = useState(true);
    const [note, setNote] = useState('');
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open modal</Button>
        <Modal
          open={open}
          title="Add task"
          description="Assign a follow-up to a teammate."
          confirmLabel="Save task"
          confirmDisabled={!note.trim()}
          dirty={note.length > 0}
          onConfirm={() => setOpen(false)}
          onClose={() => {
            setOpen(false);
            setNote('');
          }}
        >
          <label htmlFor="task-note">Task</label>
          <input id="task-note" value={note} onChange={(e) => setNote(e.target.value)} />
        </Modal>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByLabelText('Task');
    await expect(field).toHaveFocus();
    await userEvent.type(field, 'Call back about refill');
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('dialog')).toBeInTheDocument();
    await expect(canvas.getByRole('alert')).toHaveTextContent('Discard the information you entered?');
    await userEvent.click(canvas.getByRole('button', { name: 'Keep editing' }));
    await expect(canvas.getByLabelText('Task')).toHaveValue('Call back about refill');
  },
};
