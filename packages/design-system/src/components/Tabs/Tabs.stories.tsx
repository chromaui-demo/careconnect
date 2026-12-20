import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect } from 'storybook/test';
import { TabPanel, Tabs } from './Tabs';
import { figmaDesign } from '../../figma/links';

const meta: Meta<typeof Tabs> = {
  title: 'Components/Tabs',
  parameters: { design: figmaDesign('Components/Tabs') },
  component: Tabs,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Tabs>;

export const AppointmentTabs: Story = {
  render: function Render() {
    const [active, setActive] = useState('in-office');
    const tabs = [
      { id: 'prebooked', label: 'Prebooked', count: 3 },
      { id: 'in-office', label: 'In office', count: 4 },
      { id: 'completed', label: 'Completed', count: 3 },
      { id: 'cancelled', label: 'Cancelled', count: 1 },
    ];
    return (
      <div>
        <Tabs tabs={tabs} activeTab={active} onChange={setActive} />
        <TabPanel active={true} style={{ padding: '16px 0' }}>
          Showing {active} appointments
        </TabPanel>
      </div>
    );
  },
};

// Interaction test: clicking a tab selects it and swaps the panel.
export const SwitchesOnClick: Story = {
  ...AppointmentTabs,
  play: async ({ canvas, userEvent }) => {
    const completed = canvas.getByRole('tab', { name: /Completed/ });
    await userEvent.click(completed);
    await expect(completed).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByText('Showing completed appointments')).toBeInTheDocument();
  },
};

export const Pills: Story = {
  render: function Render() {
    const [active, setActive] = useState('vitals');
    return (
      <Tabs
        variant="pills"
        tabs={[
          { id: 'vitals', label: 'Vitals' },
          { id: 'allergies', label: 'Allergies' },
          { id: 'medications', label: 'Medications' },
        ]}
        activeTab={active}
        onChange={setActive}
      />
    );
  },
};

export const Hover: Story = {
  render: function Render() {
    const tabs = [
      { id: 'prebooked', label: 'Prebooked', count: 3 },
      { id: 'in-office', label: 'In office', count: 4 },
      { id: 'completed', label: 'Completed', count: 3 },
    ];
    return <Tabs tabs={tabs} activeTab="in-office" onChange={() => {}} />;
  },
  parameters: { pseudo: { hover: '.cc-tabs__tab' } },
};

export const Active: Story = {
  render: function Render() {
    const tabs = [
      { id: 'prebooked', label: 'Prebooked', count: 3 },
      { id: 'in-office', label: 'In office', count: 4 },
      { id: 'completed', label: 'Completed', count: 3 },
    ];
    return <Tabs tabs={tabs} activeTab="completed" onChange={() => {}} />;
  },
};

// Keyboard: arrow keys move between tabs (roving tabindex) and each tab controls its panel.
export const ArrowKeysMoveBetweenTabs: Story = {
  render: function Render() {
    const [active, setActive] = useState('vitals');
    const sections = [
      { id: 'vitals', label: 'Vitals' },
      { id: 'allergies', label: 'Allergies' },
      { id: 'medications', label: 'Medications' },
    ];
    return (
      <div>
        <Tabs label="Encounter sections" idPrefix="encounter" tabs={sections} activeTab={active} onChange={setActive} />
        {sections.map((s) => (
          <TabPanel key={s.id} idPrefix="encounter" tabId={s.id} active={active === s.id} style={{ padding: '16px 0' }}>
            {s.label} section
          </TabPanel>
        ))}
      </div>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('tab', { name: 'Vitals' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    const allergies = canvas.getByRole('tab', { name: 'Allergies' });
    await expect(allergies).toHaveFocus();
    await expect(allergies).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('tabpanel', { name: 'Allergies' })).toHaveTextContent('Allergies section');
    await userEvent.keyboard('{End}');
    await expect(canvas.getByRole('tab', { name: 'Medications' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('tab', { name: 'Vitals' })).toHaveFocus();
  },
};

/** Tracking-board filters: soft chips with counts; the ink pill slides to the chosen filter. */
export const FilterChips: Story = {
  render: function Render() {
    const [active, setActive] = useState('all');
    return (
      <Tabs
        variant="pills"
        label="Filter visits"
        tabs={[
          { id: 'all', label: 'All', count: 29 },
          { id: 'in-office', label: 'In office', count: 6 },
          { id: 'prebooked', label: 'Prebooked', count: 9 },
          { id: 'completed', label: 'Completed', count: 14 },
          { id: 'cancelled', label: 'Cancelled', count: 0 },
        ]}
        activeTab={active}
        onChange={setActive}
      />
    );
  },
};

export const FilterChipsSwitch: Story = {
  ...FilterChips,
  play: async ({ canvas, userEvent }) => {
    const completed = canvas.getByRole('tab', { name: /Completed/ });
    await userEvent.click(completed);
    await expect(completed).toHaveAttribute('aria-selected', 'true');
  },
};
