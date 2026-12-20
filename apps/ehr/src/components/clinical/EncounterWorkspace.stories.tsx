import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, Card, CardContent, CardHeader, CardTitle, Tabs, VitalsTrendChart } from '@careconnect/design-system';
import { useState } from 'react';
import { VitalSigns } from '../VitalSigns';
import { Timeline } from '../Timeline';
import { AppShell, APP_SHELL_ITEMS } from '../../shell/AppShell';
import '../../shell/page.css';
import { EncounterWorkspaceShell } from './EncounterWorkspaceShell';

const meta: Meta = {
  title: 'Clinical/Encounter Workspace',
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj;

const FIXED_NOW = '2026-12-17T14:26:00';

export const InPersonVisit: Story = {
  render: function Render() {
    const [tab, setTab] = useState('hpi');
    return (
      <AppShell items={APP_SHELL_ITEMS} activeItem="tracking-board" now={FIXED_NOW} onSearch={() => {}}>
        <main className="cc-page">
          <EncounterWorkspaceShell
            header={{
              className: 'ehr-page-header',
              title: 'Encounter',
              subtitle: 'Follow-up · Dr. Maya Chen · Main Clinic',
              breadcrumbs: [{ label: 'Tracking board', href: '#' }, { label: 'Alice Smith' }],
            }}
            stats={[
              { label: 'Time in room', value: '12 min', delta: 'Arrived 2:02 PM' },
              { label: 'Open orders', value: 2, delta: '1 lab pending' },
              { label: 'Balance due', value: '$25.00', delta: 'Copay' },
              { label: 'Paperwork', value: '3 of 3', delta: 'Complete' },
            ]}
            patient={{
              name: 'Alice Smith',
              mrn: 'CC-010482',
              dob: '03/14/1985',
              age: 41,
              sex: 'Female',
              status: 'in-office',
              statusLabel: 'Note in progress',
              insurance: 'Lakeshore Health Plan · PPO',
              pcp: 'Dr. Maya Chen',
              headingLevel: 'h2',
              allergies: {
                status: 'recorded',
                entries: [
                  { substance: 'Penicillin', reaction: 'Hives', severity: 'severe' },
                  { substance: 'Latex', severity: 'mild' },
                ],
              },
              actions: (
                <>
                  <Button variant="secondary">Back to tracking board</Button>
                  <Button variant="primary">Review and sign</Button>
                </>
              ),
            }}
          >
            <Tabs
              tabs={[
                { id: 'hpi', label: 'HPI' },
                { id: 'exam', label: 'Exam' },
                { id: 'plan', label: 'Plan' },
                { id: 'orders', label: 'Orders', count: 2 },
              ]}
              activeTab={tab}
              onChange={setTab}
              label="Chart sections"
            />
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: 16 }}>
              <VitalSigns
                recordedAt="2:14 PM"
                readings={[
                  { label: 'BP', value: '128/82', unit: 'mmHg', range: 'Normal under 140/90' },
                  { label: 'HR', value: '72', unit: 'bpm', range: 'Normal 50–100' },
                  {
                    label: 'Temp',
                    value: '100.9',
                    unit: '°F',
                    range: 'Normal 95–100.3',
                    status: 'warning',
                    flag: 'High',
                  },
                  { label: 'SpO₂', value: '98', unit: '%', range: 'Normal 95 or more' },
                  { label: 'RR', value: '16', unit: '/min', range: 'Normal 12–20' },
                ]}
              />
              <Card>
                <CardHeader>
                  <CardTitle>Visit timeline</CardTitle>
                </CardHeader>
                <CardContent>
                  <Timeline
                    events={[
                      {
                        id: '1',
                        time: '2:14 PM',
                        title: 'Vitals collected',
                        description: 'RN Davis',
                        variant: 'clinical',
                      },
                      { id: '2', time: '2:02 PM', title: 'Checked in', description: 'Front desk', variant: 'default' },
                      { id: '3', time: '1:58 PM', title: 'Copay collected', description: '$25.00' },
                    ]}
                  />
                </CardContent>
              </Card>
              <div style={{ gridColumn: '1 / -1' }}>
                <VitalsTrendChart height={220} />
              </div>
            </div>
          </EncounterWorkspaceShell>
        </main>
      </AppShell>
    );
  },
};
