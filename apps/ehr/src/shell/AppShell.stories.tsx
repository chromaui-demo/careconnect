import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar, Button } from '@careconnect/design-system';
import { AppShell, APP_SHELL_ITEMS } from './AppShell';
import { LiveClock as Clock } from './LiveClock';
import { freezeClockInChromatic } from './freezeClockInChromatic';
import { PageHeaderBlock } from './Page';

const meta: Meta = { title: 'Shell/App shell', parameters: { layout: 'fullscreen' } };
export default meta;
type Story = StoryObj;

const FIXED_NOW = '2026-12-17T09:41:00';

const userMenu = (
  <span className="ehr-user-menu__button" style={{ cursor: 'default' }}>
    <Avatar name="Maya Chen" size="sm" />
  </span>
);

function Frame({ active = 'tracking-board', now }: { active?: string; now?: string }) {
  const item = APP_SHELL_ITEMS.find((i) => i.id === active);
  return (
    <AppShell items={APP_SHELL_ITEMS} activeItem={active} now={now} onSearch={() => {}} userMenu={userMenu}>
      <div className="cc-page">
        <PageHeaderBlock
          title={item?.label ?? 'Tracking board'}
          subtitle="Main Clinic · 3 in office, 2 still to arrive"
          actions={
            <>
              <Button variant="secondary">Print day sheet</Button>
              <Button variant="primary">New walk-in</Button>
            </>
          }
        />
      </div>
    </AppShell>
  );
}

/** The light sidebar with live counts, the search pill and the clinic clock frozen at 9:41 AM. */
export const Default: Story = {
  render: () => <Frame now={FIXED_NOW} />,
};

/** Billing staff land in the back-office group. */
export const BillingActive: Story = {
  render: () => <Frame active="billing" now={FIXED_NOW} />,
};

/** The clock on its own, frozen: no live dot pulse, no timer. */
export const ClockFrozen: Story = {
  render: () => (
    <div style={{ padding: 16, display: 'inline-flex', background: 'var(--cc-bg)' }}>
      <Clock now={FIXED_NOW} />
    </div>
  ),
};

/**
 * The shell on the real clock, ticking each minute with a pulsing live dot.
 *
 * In Storybook it follows the real time. In Chromatic, `freezeClockInChromatic` fixes `Date` at
 * 9:41 AM (mockdate, only when `isChromatic()`), so the snapshot is the same on every build while
 * the story still runs the live code path. Chromatic pauses the CSS pulse at its end state, so the
 * animation itself never causes a diff.
 */
export const LiveClock: Story = {
  beforeEach: freezeClockInChromatic(FIXED_NOW),
  render: () => <Frame />,
};

/** Under 1100px the sidebar folds into a drawer behind the menu button. */
export const NarrowScreen: Story = {
  render: () => <Frame now={FIXED_NOW} />,
  globals: { viewport: { value: 'tablet', isRotated: false } },
};
