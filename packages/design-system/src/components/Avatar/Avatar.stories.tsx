import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar, PatientAvatar } from './Avatar';
import { figmaDesign } from '../../figma/links';

const meta: Meta<typeof Avatar> = {
  title: 'Components/Avatar',
  parameters: { design: figmaDesign('Components/Avatar') },
  component: Avatar,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Avatar>;

export const Default: Story = { args: { name: 'Alice Smith' } };
export const Large: Story = { args: { name: 'Bob Johnson', size: 'lg' } };
export const Patient: Story = {
  render: () => <PatientAvatar patient={{ firstName: 'Diana', lastName: 'Williams' }} size="lg" />,
};

/** Initials take a service hue chosen from the name, so the same person keeps the same colour. */
export const HueSet: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      {['Maria Gonzalez', 'James O’Connor', 'Alice Smith', 'Bob Johnson', 'Grace Whitfield', 'Diana Brown'].map(
        (name) => (
          <Avatar key={name} name={name} size="lg" />
        ),
      )}
      <Avatar name="Dr. Maya Chen" size="xl" />
    </div>
  ),
};

/** With a photo (served to Storybook from the portal's licensed stand-in photos). */
export const Photo: Story = {
  args: { name: 'Dr. Maya Chen', src: 'photos/dr-maya-chen.jpg', size: 'xl' },
};
