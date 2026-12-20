import type { Meta, StoryObj } from '@storybook/react-vite';
import { PatientBanner } from './PatientBanner';
import { Button } from '@careconnect/design-system';

const meta: Meta<typeof PatientBanner> = {
  title: 'Clinical/PatientBanner',
  component: PatientBanner,
  tags: ['autodocs'],
};
export default meta;
type Story = StoryObj<typeof PatientBanner>;

export const ActiveEncounter: Story = {
  args: {
    name: 'Alice Smith',
    mrn: 'CC-010482',
    dob: '03/14/1985',
    age: 41,
    sex: 'Female',
    status: 'in-office',
    alerts: ['Penicillin allergy', 'Fall risk'],
    actions: (
      <>
        <Button variant="secondary" size="sm">
          Message
        </Button>
        <Button size="sm">Open encounter</Button>
      </>
    ),
  },
};

export const WithAllergyBand: Story = {
  args: {
    ...ActiveEncounter.args,
    headingLevel: 'h1',
    alerts: [],
    statusLabel: 'Note in progress',
    insurance: 'Lakeshore Health Plan · PPO',
    pcp: 'Dr. Maya Chen',
    details: <span>Visit reason: sore throat and fever for 3 days</span>,
    allergies: {
      status: 'recorded',
      entries: [
        { substance: 'Penicillin', reaction: 'Hives', severity: 'severe' },
        { substance: 'Latex', severity: 'mild' },
      ],
    },
  },
};

export const NoKnownDrugAllergies: Story = {
  args: { ...ActiveEncounter.args, alerts: [], allergies: { status: 'nkda', entries: [] } },
};

export const AllergiesNotRecorded: Story = {
  args: { ...ActiveEncounter.args, alerts: [], allergies: { status: 'unrecorded', entries: [] } },
};

/** CC-103: a very long synthetic name wraps instead of pushing the actions off; the title repeats it in full. */
export const LongPatientName: Story = {
  args: {
    ...WithAllergyBand.args,
    name: 'Maximiliana Alexandrina Featherstonehaugh-Vanderberg-Okonkwo',
  },
};

/** CC-103 at phone width: the actions drop below the identity fields and stay reachable. */
export const LongPatientNameNarrow: Story = {
  args: LongPatientName.args,
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 380 }}>
        <Story />
      </div>
    ),
  ],
};
