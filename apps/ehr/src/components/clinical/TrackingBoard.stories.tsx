import type { Meta, StoryObj } from '@storybook/react-vite';
import { useMemo, useState } from 'react';
import type { Appointment } from '@careconnect/api-client';
import { Button } from '@careconnect/design-system';
import { PageHeaderBlock } from '../../shell/Page';
import { AppointmentsFilterBarDemo } from '../AppointmentsFilterBar';
import { useNow } from '../frontdesk/WaitTime';
import { TrackingBoardView } from './TrackingBoardView';
import { TrackingBoardZones, boardOrder, trackingBoardColumns } from './trackingBoard';
import { BOARD_NOW, BOARD_TODAY, boardAppointments, longNameAppointment } from './fixtures';

const meta: Meta = {
  title: 'Clinical/Tracking Board',
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div style={{ minHeight: '100vh', padding: '24px 32px', background: 'var(--cc-bg)' }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;
type Story = StoryObj;

const noop = () => {};

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'in-office', label: 'In office' },
  { id: 'prebooked', label: 'Prebooked' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

/** Moves a fixture day so BOARD_NOW lands on `now`, keeping every wait the same length. */
function shiftDay(list: Appointment[], now: number): Appointment[] {
  const offset = now - BOARD_NOW.getTime();
  const move = (iso?: string) => (iso ? new Date(new Date(iso).getTime() + offset).toISOString() : iso);
  return list.map((a) => ({ ...a, scheduledTime: move(a.scheduledTime)!, checkInTime: move(a.checkInTime) }));
}

function Board({ appointments, now, today }: { appointments: Appointment[]; now: number; today: string }) {
  const [tab, setTab] = useState('all');
  const sorted = useMemo(() => [...appointments].sort(boardOrder), [appointments]);
  const waiting = sorted.filter((a) => a.status === 'in-office');
  const rows = sorted.filter((a) => tab === 'all' || a.status === tab);
  const counts = (id: string) => (id === 'all' ? sorted.length : sorted.filter((a) => a.status === id).length);
  return (
    <div style={{ maxWidth: 1392, margin: '0 auto' }}>
      <PageHeaderBlock
        title="Tracking board"
        subtitle={`Main Clinic · ${waiting.length} in office, ${counts('prebooked')} still to arrive`}
        actions={
          <>
            <Button variant="secondary">Add patient</Button>
            <Button variant="primary">New walk-in</Button>
          </>
        }
      />
      <TrackingBoardView
        summary={
          <TrackingBoardZones
            waiting={waiting}
            prebookedCount={counts('prebooked')}
            completedCount={counts('completed')}
            now={now}
          />
        }
        filters={{
          date: today,
          onDateChange: noop,
          today,
          location: 'all',
          onLocationChange: noop,
          locationOptions: [{ value: 'all', label: 'All locations' }],
          provider: 'all',
          onProviderChange: noop,
          providerOptions: [{ value: 'all', label: 'All providers' }],
          visitType: 'all',
          onVisitTypeChange: noop,
          visitTypeOptions: [{ value: 'all', label: 'All visit types' }],
          search: '',
          onSearchChange: noop,
          activeTab: tab,
          onTabChange: setTab,
          statusTabs: STATUS_TABS.map((t) => ({ ...t, count: counts(t.id) })),
          note: 'In-office patients first, longest wait first; then by scheduled time.',
        }}
        gridColumns={trackingBoardColumns({ now, nextId: waiting[0]?.id })}
        gridRows={rows}
        getRowHref={(a) => `#visit-${a.id}`}
      />
    </div>
  );
}

/** The front-desk board on a fixed clock (9:41 AM): waits, ages and the Next marker never drift. */
export const FullBoard: Story = {
  render: () => <Board appointments={boardAppointments} now={BOARD_NOW.getTime()} today={BOARD_TODAY} />,
};

/** CC-103: a very long synthetic name truncates; hover shows the full name and the actions stay in view. */
export const LongPatientName: Story = {
  render: () => (
    <Board
      appointments={[longNameAppointment, ...boardAppointments.slice(1)]}
      now={BOARD_NOW.getTime()}
      today={BOARD_TODAY}
    />
  ),
};

/**
 * The same board on the real clock: wait bars and figures tick every 30 seconds.
 *
 * This story exists to show how Chromatic treats time-dependent UI: the board is rebuilt around
 * the real time, so the clock-dependent text can differ between builds and Chromatic flags it.
 * The fix is the one FullBoard uses: pass a fixed `now` to every time-dependent component (or
 * freeze Date in a decorator) so snapshots are deterministic. To keep a live story out of
 * visual tests, set `parameters.chromatic.disableSnapshot`.
 */
export const LiveClock: Story = {
  render: function Render() {
    const now = useNow();
    const appointments = useMemo(() => shiftDay(boardAppointments, Date.now()), []);
    const today = new Date(now).toLocaleDateString('en-CA');
    return <Board appointments={appointments} now={now} today={today} />;
  },
};

export const FilterBarOnly: Story = {
  render: () => <AppointmentsFilterBarDemo />,
};
