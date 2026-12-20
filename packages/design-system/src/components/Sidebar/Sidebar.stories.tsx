import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { expect } from 'storybook/test';
import { CareConnectLogo } from '../Navbar';
import { Sidebar } from './Sidebar';
import { figmaDesign } from '../../figma/links';

const meta: Meta<typeof Sidebar> = { title: 'Layout/Sidebar', parameters: { design: figmaDesign('Layout/Sidebar') }, component: Sidebar, tags: ['autodocs'] };
export default meta;
type Story = StoryObj<typeof Sidebar>;

/** Story glyphs: authored on a 24px grid with a 2px round-capped stroke, like the area pictograms. */
function Glyph({ d }: { d: string }): ReactNode {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}
const icons = {
  schedule: <Glyph d="M4 6h16v14H4V6ZM4 10h16M8 3v4M16 3v4" />,
  queue: <Glyph d="M4 6h16M4 12h16M4 18h10" />,
  encounters: <Glyph d="M7 3h10v18H7V3ZM10 8h4M10 12h4M10 16h2" />,
  labs: <Glyph d="M9 3h6M10 3v6.5L4.6 18.4A1.7 1.7 0 0 0 6.1 21h11.8a1.7 1.7 0 0 0 1.5-2.6L14 9.5V3" />,
  fax: <Glyph d="M7 9V3h10v6M5 9h14v9H5V9ZM8 18v3h8v-3" />,
  reports: <Glyph d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3" />,
  admin: (
    <Glyph d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" />
  ),
};

export const EhrNav: Story = {
  args: {
    footer: 'CareConnect EHR · v0.3.1',
    items: [
      { id: 'schedule', label: 'Schedule', icon: icons.schedule, group: 'Front desk' },
      { id: 'queue', label: 'Patient queue', icon: icons.queue, active: true, badge: 14, group: 'Front desk' },
      { id: 'encounters', label: 'Encounters', icon: icons.encounters, group: 'Clinical' },
      { id: 'labs', label: 'Lab inbox', icon: icons.labs, badge: 3, group: 'Clinical' },
      { id: 'fax', label: 'Fax', icon: icons.fax, group: 'Office' },
      { id: 'reports', label: 'Reports', icon: icons.reports, group: 'Office' },
      { id: 'admin', label: 'Admin', icon: icons.admin, group: 'Office' },
    ],
  },
};

/** Area dots instead of glyphs: each item shows its area's hue. */
export const AreaKeys: Story = {
  args: {
    label: 'Work areas',
    items: [
      { id: 'frontdesk', label: 'Front desk', area: 'frontdesk', badge: 6 },
      { id: 'clinical', label: 'Clinical', area: 'clinical', active: true, badge: 14 },
      { id: 'labs', label: 'Labs & results', area: 'labs', badge: 3 },
      { id: 'billing', label: 'Billing', area: 'billing' },
    ],
  },
};

export const Hover: Story = {
  args: {
    footer: 'CareConnect EHR · v0.3.1',
    items: [
      { id: 'schedule', label: 'Schedule', icon: icons.schedule },
      { id: 'queue', label: 'Patient queue', icon: icons.queue, badge: 14 },
      { id: 'encounters', label: 'Encounters', icon: icons.encounters },
    ],
  },
  parameters: { pseudo: { hover: '.cc-sidebar__item' } },
};

export const Active: Story = {
  args: {
    footer: 'CareConnect EHR · v0.3.1',
    items: [
      { id: 'schedule', label: 'Schedule', icon: icons.schedule },
      { id: 'queue', label: 'Patient queue', icon: icons.queue, active: true, badge: 14 },
      { id: 'encounters', label: 'Encounters', icon: icons.encounters },
    ],
  },
};

/**
 * The EHR app shell: logo on top, router links (`href` + `renderLink`), counts as neutral pills
 * and a "Back office" group. Items with `href` render as links with aria-current on the current one.
 */
export const AppShell: Story = {
  render: () => (
    <div style={{ background: 'var(--cc-bg)', minHeight: 560, display: 'flex' }}>
      <Sidebar
        label="Main navigation"
        header={<CareConnectLogo />}
        renderLink={({ children, ...link }) => <a {...link}>{children}</a>}
        items={[
          { id: 'board', label: 'Tracking board', href: '#board', badge: 12, active: true },
          { id: 'patients', label: 'Patients', href: '#patients' },
          { id: 'tasks', label: 'Tasks', href: '#tasks', badge: 4 },
          { id: 'fax', label: 'Fax', href: '#fax' },
          { id: 'labs', label: 'Lab inbox', href: '#labs', badge: 5 },
          { id: 'billing', label: 'Billing', href: '#billing', group: 'Back office' },
          { id: 'reports', label: 'Reports', href: '#reports', group: 'Back office' },
          { id: 'admin', label: 'Admin', href: '#admin', group: 'Back office' },
        ]}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: /Tracking board/ })).toHaveAttribute('aria-current', 'page');
    await expect(canvas.getByRole('link', { name: 'Fax' })).toHaveAttribute('href', '#fax');
  },
};
