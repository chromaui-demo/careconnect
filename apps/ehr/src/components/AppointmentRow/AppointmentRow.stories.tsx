import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppointmentQueueCard, AppointmentRow, longNameAppointment, sampleAppointments } from './AppointmentRow';

const meta: Meta = { title: 'Clinical/AppointmentQueue', tags: ['autodocs'] };
export default meta;
type Story = StoryObj;

/** CC-112: the small ghost and primary actions sit in a fixed column with a clear gap. */
export const SingleRow: Story = {
  render: () => <AppointmentRow appointment={sampleAppointments[0]} onOpen={() => {}} onMessage={() => {}} />,
};

export const QueueCard: Story = {
  render: () => <AppointmentQueueCard title="Main clinic — morning" appointments={sampleAppointments} />,
};

/** CC-103: a long synthetic name truncates with the full name in its tooltip; both actions stay reachable. */
export const LongPatientName: Story = {
  render: () => <AppointmentRow appointment={longNameAppointment} onOpen={() => {}} onMessage={() => {}} />,
};

/** CC-103 at a narrow width: the actions move under the patient instead of being pushed off. */
export const LongPatientNameNarrow: Story = {
  render: () => (
    <div style={{ maxWidth: 420 }}>
      <AppointmentQueueCard
        title="Main clinic — morning"
        appointments={[longNameAppointment, ...sampleAppointments.slice(1)]}
        onOpen={() => {}}
      />
    </div>
  ),
};
