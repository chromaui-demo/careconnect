import type { Meta, StoryObj } from '@storybook/react-vite';
import { Timeline } from './Timeline';

const meta: Meta<typeof Timeline> = { title: 'Clinical/Timeline', component: Timeline, tags: ['autodocs'] };
export default meta;
type Story = StoryObj<typeof Timeline>;

export const VisitFlow: Story = {
  args: {
    events: [
      { id: '1', time: '2:14 PM', title: 'Vitals collected', description: 'RN Davis · Room 3', variant: 'clinical' },
      { id: '2', time: '2:02 PM', title: 'Patient checked in', description: 'Front desk kiosk', variant: 'default' },
      { id: '3', time: '1:45 PM', title: 'Intake paperwork completed', variant: 'system' },
      {
        id: '3b',
        time: '1:30 PM',
        title: 'Lipid panel resulted',
        description: 'Reference lab · reviewed by Dr. Chen',
        area: 'labs',
      },
      { id: '3c', time: '1:10 PM', title: 'Copay collected', description: '$25.00 · card on file', area: 'billing' },
      { id: '4', time: 'Yesterday', title: 'Appointment confirmed via SMS', variant: 'system' },
    ],
  },
};

// Given oldest first with machine-readable times, the timeline still shows the newest event first as "Latest".
export const OrdersByTime: Story = {
  args: {
    events: [
      {
        id: 'a',
        time: 'Oct 2, 9:00 AM',
        dateTime: '2026-10-02T14:00:00Z',
        title: 'Annual physical',
        variant: 'clinical',
      },
      { id: 'b', time: 'Nov 14, 10:30 AM', dateTime: '2026-11-14T16:30:00Z', title: 'Follow-up', variant: 'clinical' },
    ],
  },
};
