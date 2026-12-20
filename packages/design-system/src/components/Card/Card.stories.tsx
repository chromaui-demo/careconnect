import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card, CardContent, CardHeader, CardTitle } from './Card';
import { Badge } from '../Badge';
import { figmaDesign } from '../../figma/links';
import { allModes } from '../../../.storybook/modes';

const meta: Meta<typeof Card> = {
  title: 'Components/Card',
  parameters: {
    design: figmaDesign('Components/Card'),
    chromatic: { modes: { light: allModes.light, dark: allModes.dark } },
  },
  component: Card,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Card>;

export const Default: Story = {
  render: () => (
    <Card style={{ maxWidth: 400 }}>
      <CardHeader>
        <CardTitle>Vital signs</CardTitle>
        <Badge variant="in-office" dot>
          In office
        </Badge>
      </CardHeader>
      <CardContent>
        <p style={{ margin: 0 }}>Temperature: 98.6°F · BP: 120/80 · HR: 72 bpm</p>
      </CardContent>
    </Card>
  ),
};

export const Elevated: Story = {
  args: { elevated: true, padding: 'lg', children: 'Elevated card with shadow' },
};

export const Interactive: Story = {
  render: () => (
    <Card interactive style={{ maxWidth: 400 }}>
      <CardHeader>
        <CardTitle>Annual wellness visit</CardTitle>
      </CardHeader>
      <CardContent>
        <p style={{ margin: 0 }}>Tue, Oct 20 · 9:30 AM with Dr. Maya Chen</p>
      </CardContent>
    </Card>
  ),
};

export const InteractiveHover: Story = {
  ...Interactive,
  parameters: { pseudo: { hover: true } },
};
