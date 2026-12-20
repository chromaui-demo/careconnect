import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { MessageThread } from './MessageThread';
import { STORY_TIME_ZONE, lipidThread } from '../../fixtures/stories';

const meta = {
  title: 'Components/MessageThread',
  component: MessageThread,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  args: {
    providerName: lipidThread.providerName,
    messages: lipidThread.messages,
    timeZone: STORY_TIME_ZONE,
  },
} satisfies Meta<typeof MessageThread>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The care team on the left in lilac with their portrait, the patient on the right in evergreen. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('list', { name: 'Conversation' })).toBeVisible();
    await expect(canvas.getByText('You')).toBeVisible();
  },
};

/** A care-team member without a stand-in portrait gets initials. */
export const InitialsAvatar: Story = { args: { providerName: 'Nurse Jordan Ellis' } };

export const Mobile: Story = { globals: { viewport: { value: 'mobile', isRotated: false } } };
