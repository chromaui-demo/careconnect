import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import { Avatar } from './Avatar';

const meta = {
  title: 'Components/Avatar',
  component: Avatar,
  args: { name: 'Alice Smith' },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Sizes: Story = {
  render: () => (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <Avatar name="Alice Smith" size="sm" />
      <Avatar name="Dr. Priya Raman" size="md" />
      <Avatar name="Jordan" size="lg" />
      <Avatar name="Samuel Okafor" size="xl" />
    </View>
  ),
};

/** Initials sit on one of the service hues, picked from the name so a person keeps their colour. */
export const Hues: Story = {
  render: () => (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      {(['frontdesk', 'clinical', 'messages', 'labs', 'billing'] as const).map((hue) => (
        <Avatar key={hue} name="Maria Gonzalez" hue={hue} />
      ))}
    </View>
  ),
};
