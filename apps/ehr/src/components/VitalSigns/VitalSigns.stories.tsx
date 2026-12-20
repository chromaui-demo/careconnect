import type { Meta, StoryObj } from '@storybook/react-vite';
import { VitalSigns } from './VitalSigns';

const meta: Meta<typeof VitalSigns> = { title: 'Clinical/VitalSigns', component: VitalSigns, tags: ['autodocs'] };
export default meta;
type Story = StoryObj<typeof VitalSigns>;

export const TriagePanel: Story = {
  args: {
    recordedAt: '2:14 PM',
    readings: [
      { label: 'BP', value: '128/82', unit: 'mmHg', range: 'Normal under 140/90' },
      { label: 'HR', value: '104', unit: 'bpm', range: 'Normal 50–100', status: 'warning', flag: 'High' },
      { label: 'Temp', value: '98.4', unit: '°F', range: 'Normal 95–100.3' },
      { label: 'SpO₂', value: '97', unit: '%', range: 'Normal 95 or more' },
      { label: 'RR', value: '16', unit: '/min', range: 'Normal 12–20' },
      { label: 'Weight', value: '162', unit: 'lb' },
    ],
  },
};

/** A critical reading: the plate, figure and flag all change, so colour is never the only cue. */
export const CriticalReading: Story = {
  args: {
    recordedAt: '2:31 PM',
    readings: [
      {
        label: 'BP',
        value: '182/116',
        unit: 'mmHg',
        range: 'Normal under 140/90',
        status: 'critical',
        flag: 'Critical high',
      },
      { label: 'HR', value: '96', unit: 'bpm', range: 'Normal 50–100' },
      { label: 'Temp', value: '98.9', unit: '°F', range: 'Normal 95–100.3' },
      { label: 'SpO₂', value: '91', unit: '%', range: 'Normal 95 or more', status: 'warning', flag: 'Low' },
      { label: 'RR', value: '18', unit: '/min', range: 'Normal 12–20' },
    ],
  },
};
