import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect } from 'storybook/test';
import { Avatar } from '../Avatar';
import { CareConnectLogo, Navbar } from './Navbar';
import { figmaDesign } from '../../figma/links';

const meta: Meta<typeof Navbar> = {
  title: 'Layout/Navbar',
  parameters: { design: figmaDesign('Layout/Navbar') },
  component: Navbar,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Navbar>;

export const EHRNavigation: Story = {
  render: function Render() {
    const [active, setActive] = useState('tracking-board');
    return (
      <Navbar
        logo={<CareConnectLogo />}
        domain="se-tools.net"
        items={[
          { id: 'tracking-board', label: 'Tracking board' },
          { id: 'patients', label: 'Patients' },
          { id: 'admin', label: 'Admin' },
          { id: 'tasks', label: 'Tasks' },
          { id: 'reports', label: 'Reports' },
        ]}
        activeItem={active}
        onNavigate={setActive}
        userMenu={<Avatar name="Dr. Maya Chen" size="sm" />}
      />
    );
  },
};

export const Hover: Story = {
  render: () => (
    <Navbar
      logo={<CareConnectLogo />}
      domain="se-tools.net"
      items={[
        { id: 'tracking-board', label: 'Tracking board' },
        { id: 'patients', label: 'Patients' },
        { id: 'admin', label: 'Admin' },
      ]}
      activeItem="tracking-board"
      onNavigate={() => {}}
      userMenu={<Avatar name="Dr. Maya Chen" size="sm" />}
    />
  ),
  parameters: { pseudo: { hover: '.cc-navbar__link' } },
};

export const Active: Story = {
  render: () => (
    <Navbar
      logo={<CareConnectLogo />}
      domain="se-tools.net"
      items={[
        { id: 'tracking-board', label: 'Tracking board' },
        { id: 'patients', label: 'Patients' },
        { id: 'admin', label: 'Admin' },
      ]}
      activeItem="patients"
      onNavigate={() => {}}
      userMenu={<Avatar name="Dr. Maya Chen" size="sm" />}
    />
  ),
};

const linkItems = [
  { id: 'tracking-board', label: 'Tracking board', href: '#visits' },
  { id: 'patients', label: 'Patients', href: '#patients' },
  { id: 'tasks', label: 'Tasks', href: '#tasks' },
  { id: 'reports', label: 'Reports', href: '#reports' },
];

// Items with href render as links; the current one carries aria-current="page".
export const Links: Story = {
  render: () => (
    <Navbar
      logo={<CareConnectLogo />}
      items={linkItems}
      activeItem="patients"
      userMenu={<Avatar name="Dr. Maya Chen" size="sm" />}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Patients' })).toHaveAttribute('aria-current', 'page');
    await expect(canvas.getByRole('link', { name: 'Tasks' })).toHaveAttribute('href', '#tasks');
  },
};

// Narrow screens (768 px and below): the links move behind a menu button. Open it from the canvas.
export const NarrowMenu: Story = {
  ...Links,
  play: undefined,
  globals: { viewport: { value: 'mobile', isRotated: false } },
};

// The open menu: places move into a rounded floating panel under the menu pill.
export const NarrowMenuOpen: Story = {
  ...Links,
  globals: { viewport: { value: 'mobile', isRotated: false } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Menu' }));
    await expect(canvas.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'true');
  },
};

/** The patient portal: places with an area of care carry that area's hue dot. */
export const PortalWithAreas: Story = {
  render: () => (
    <Navbar
      logo={<CareConnectLogo />}
      navLabel="Patient portal"
      items={[
        { id: 'home', label: 'Home', href: '#home' },
        { id: 'visits', label: 'Visits', href: '#visits', area: 'frontdesk' },
        { id: 'messages', label: 'Messages', href: '#messages', area: 'messages' },
        { id: 'results', label: 'Results', href: '#results', area: 'labs' },
        { id: 'medications', label: 'Medications', href: '#medications', area: 'clinical' },
        { id: 'billing', label: 'Billing', href: '#billing', area: 'billing' },
      ]}
      activeItem="home"
      userMenu={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 500 }}>
          <Avatar name="Alice Smith" size="sm" />
          Alice Smith
        </span>
      }
    />
  ),
};

/**
 * The logo at each size. `sm` (24px mark) draws the small mark with heavier strokes and one pulse
 * peak; `md` (30px) and `lg` (40px) draw the full mark. Switch the toolbar theme to see the tile
 * stay evergreen on the dark ground.
 */
export const Logo: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: 24, color: 'var(--cc-text)' }}>
      <CareConnectLogo size="sm" />
      <CareConnectLogo size="md" />
      <CareConnectLogo size="lg" />
    </div>
  ),
};
