import type { Meta, StoryObj } from '@storybook/react-vite';
import { PageHeader } from './PageHeader';
import { Button } from '../Button';
import { figmaDesign } from '../../figma/links';

const meta: Meta<typeof PageHeader> = { title: 'Layout/PageHeader', parameters: { design: figmaDesign('Layout/PageHeader') }, component: PageHeader, tags: ['autodocs'] };
export default meta;
type Story = StoryObj<typeof PageHeader>;

export const QueuePage: Story = {
  args: {
    title: 'Tracking board',
    subtitle: 'Main Clinic · 3 in office, 2 still to arrive',
    breadcrumbs: [{ label: 'EHR', href: '#' }, { label: 'Queue' }],
    actions: (
      <>
        <Button variant="secondary">Print day sheet</Button>
        <Button>New walk-in</Button>
      </>
    ),
  },
};

export const WithArea: Story = {
  args: {
    title: 'Lab inbox',
    subtitle: '11 results to review, 2 flagged abnormal',
    area: 'labs',
    actions: <Button variant="secondary">Mark all reviewed</Button>,
  },
};
