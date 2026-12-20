import type { Meta, StoryObj } from '@storybook/react-vite';
import { ScheduleCalendar, sampleScheduleEvents } from './ScheduleCalendar';
import { figmaDesign } from '../../figma/links';

const meta: Meta<typeof ScheduleCalendar> = {
  title: 'Clinical/ScheduleCalendar',
  component: ScheduleCalendar,
  tags: ['autodocs'],
  parameters: { design: figmaDesign('Clinical/ScheduleCalendar'), layout: 'padded' },
};

export default meta;
type Story = StoryObj<typeof ScheduleCalendar>;

// Pinned to the sample events' week, and to a fixed "now", so the stories never depend on
// today's date: the coral now line and the highlighted day are the same in every snapshot.
const initialDate = '2026-08-21';
const now = '2026-08-21T10:40:00';

export const WeekView: Story = {
  args: { events: sampleScheduleEvents, initialView: 'timeGridWeek', initialDate, now, height: 640 },
};

export const DayView: Story = {
  args: { events: sampleScheduleEvents, initialView: 'timeGridDay', initialDate, now, height: 640 },
};

export const MonthView: Story = {
  args: { events: sampleScheduleEvents, initialView: 'dayGridMonth', initialDate, now, height: 560 },
};

/**
 * Uses the real clock: no `initialDate` and no `now`, so the calendar opens on today's week and the
 * coral now line sits at the current minute. Every Chromatic build captures a different date and line
 * position, so this story is expected to show changes on each run. It exists to demonstrate how
 * Chromatic flags time-dependent UI; the fix is what the other stories do: pass a fixed `now`
 * (and `initialDate`), or mock the date globally in the Storybook preview.
 */
export const LiveClock: Story = {
  args: { events: sampleScheduleEvents, initialView: 'timeGridWeek', height: 640 },
};
