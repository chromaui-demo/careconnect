import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { AppointmentSummaryCard } from './AppointmentSummaryCard';

const meta = {
  title: 'Components/AppointmentSummaryCard',
  component: AppointmentSummaryCard,
  tags: ['autodocs'],
  parameters: {
    // The Design tab and Chromatic's Designs view show this Figma frame next to the story.
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/p50bGlCweI9dWFjv9nirhq/CareConnect-Visit-planning-prototype?node-id=4-7',
    },
    docs: {
      description: {
        component:
          'Patient-facing visit summary with a single primary action. Date and time labels are supplied by the caller; pass `timeZone` so the date tile matches them.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '40rem', margin: '0 auto' }}>
        <Story />
      </div>
    ),
  ],
  args: {
    appointment: {
      id: 'visit-wellness',
      reason: 'Annual wellness visit',
      dateLabel: 'Tuesday, October 20, 2026',
      timeLabel: '9:30 AM CDT',
      dateTime: '2026-10-20T09:30:00-05:00',
      provider: 'Dr. Maya Chen',
      location: 'Northside Clinic · Suite 200',
      serviceMode: 'in-person',
    },
    onViewVisit: fn(),
    timeZone: 'America/Chicago',
  },
} satisfies Meta<typeof AppointmentSummaryCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const InPerson: Story = {};

export const Virtual: Story = {
  args: { appointment: { ...meta.args.appointment, location: 'Video visit', serviceMode: 'virtual' } },
};

export const LongDetails: Story = {
  args: {
    appointment: {
      ...meta.args.appointment,
      reason: 'Follow-up for your annual wellness visit and care plan',
      provider: 'Dr. Maya Chen, MD, MPH, FAAFP',
      location: 'Northside Family Medicine and Preventive Care · Suite 200',
    },
  },
};

/**
 * CC-112: the LongDetails visit at phone width. The details wrap and the default primary action
 * moves to a full-width row of its own instead of being squeezed beside them.
 */
export const LongDetailsNarrow: Story = {
  args: LongDetails.args,
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '22rem', margin: '0 auto' }}>
        <Story />
      </div>
    ),
  ],
};

export const OpensVisitWithKeyboard: Story = {
  play: async ({ args, canvas, userEvent, step }) => {
    await step('Identify the appointment and primary action', async () => {
      await expect(canvas.getByRole('heading', { name: args.appointment.reason })).toBeVisible();
      await expect(canvas.getByText(args.appointment.provider)).toBeVisible();
    });
    await step('Open this visit using the keyboard', async () => {
      const button = canvas.getByRole('button', { name: 'View visit' });
      await userEvent.tab();
      await expect(button).toHaveFocus();
      await userEvent.keyboard('{Enter}');
      await expect(args.onViewVisit).toHaveBeenCalledOnce();
      await expect(args.onViewVisit).toHaveBeenCalledWith(args.appointment.id);
    });
  },
};
