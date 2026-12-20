import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ComponentProps } from 'react';
import { expect, fn } from 'storybook/test';
import type { TimeSlot } from '@careconnect/api-client';
import { TimeSlotPicker } from './TimeSlotPicker';
import { STORY_NOW, STORY_TIME_ZONE, makeSlots, storySlots } from '../fixtures/stories';

const meta = {
  title: 'Components/TimeSlotPicker',
  component: TimeSlotPicker,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Open times as day columns. Slots before `now` are hidden, so stories pin `now` and the time zone; `LiveClock` uses the real clock to show what an unfrozen story does in Chromatic.',
      },
    },
  },
  args: { slots: storySlots, now: STORY_NOW, timeZone: STORY_TIME_ZONE, onSelect: fn() },
} satisfies Meta<typeof TimeSlotPicker>;
export default meta;
type Story = StoryObj<typeof meta>;

function Stateful(args: ComponentProps<typeof TimeSlotPicker>) {
  const [selected, setSelected] = useState<TimeSlot | undefined>(
    args.selectedId ? args.slots.find((s) => s.id === args.selectedId) : undefined,
  );
  return (
    <TimeSlotPicker
      {...args}
      selectedId={selected?.id}
      onSelect={(s) => {
        setSelected(s);
        args.onSelect(s);
      }}
    />
  );
}

export const ThreeDays: Story = { render: (args) => <Stateful {...args} /> };

export const Selected: Story = {
  args: { selectedId: 'slot-2026-10-20-11:00' },
  render: (args) => <Stateful {...args} />,
};

export const ChooseWithKeyboard: Story = {
  render: (args) => <Stateful {...args} />,
  play: async ({ args, canvas, userEvent }) => {
    const first = canvas.getAllByRole('button')[0];
    first.focus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onSelect).toHaveBeenCalledOnce();
    await expect(first).toHaveAttribute('aria-pressed', 'true');
  },
};

/** Every slot is in the past relative to `now`: the board teaches what to do instead. */
export const NoOpenTimes: Story = { args: { now: '2026-10-30T09:00:00-05:00' } };

/**
 * Real clock: the slots are generated from the moment the story loads and `now` is left out, so
 * the dates on the board change every day. Exists to show how Chromatic reports a time-dependent
 * story; the other stories freeze it by passing `now` and `timeZone`.
 */
export const LiveClock: Story = {
  args: { now: undefined, timeZone: undefined },
  render: (args) => <Stateful {...args} slots={makeSlots(new Date())} />,
};
