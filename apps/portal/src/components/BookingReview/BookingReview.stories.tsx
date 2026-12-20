import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { BookingReview } from './BookingReview';
import { STORY_TIME_ZONE } from '../../fixtures/stories';
import { settled } from '../../stories/play-utils';

const meta = {
  title: 'Components/BookingReview',
  component: BookingReview,
  parameters: {
    docs: {
      description: {
        component:
          'Booking step 4 (CC-102). Date, time and visit type are shown before submission; a failed request keeps every choice and offers a retry.',
      },
    },
  },
  args: {
    serviceMode: 'in-person',
    place: 'Main Clinic',
    reason: 'Annual physical',
    slotTime: '2026-10-20T09:30:00-05:00',
    patientName: 'Alice Smith',
    changeLinks: { visit: '#visit', time: '#time', patient: '#patient' },
    missing: [],
    error: null,
    loading: false,
    onConfirm: fn(),
    onBack: fn(),
    onDismissError: fn(),
    timeZone: STORY_TIME_ZONE,
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '48rem' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BookingReview>;
export default meta;
type Story = StoryObj<typeof meta>;

export const ReadyToConfirm: Story = {
  play: async ({ canvas, canvasElement }) => {
    await settled(canvasElement);
    await expect(canvas.getByText('Tue Oct 20', { exact: false })).toBeInTheDocument();
    await expect(canvas.getByText(/In person · Main Clinic/)).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Confirm visit' })).toBeEnabled();
  },
};

export const VideoVisit: Story = { args: { serviceMode: 'virtual', place: 'Video visit', reason: 'Skin rash' } };

export const MissingDetails: Story = {
  args: {
    slotTime: null,
    patientName: '',
    missing: [
      { label: 'a time', to: '#time' },
      { label: 'the patient’s name and date of birth', to: '#patient' },
    ],
  },
};

/** CC-102: the request failed. Every choice is still shown, and Try again resubmits them. */
export const ConfirmFailed: Story = {
  args: {
    error:
      'We couldn’t confirm your booking. Your choices are saved here. Check your visits before trying again, or pick another time.',
  },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    await settled(canvasElement);
    await expect(canvas.getByText('Annual physical')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(args.onConfirm).toHaveBeenCalledOnce();
  },
};

export const Confirming: Story = { args: { loading: true } };
