import { takeSnapshot } from '@chromatic-com/vitest';
import { useState } from 'react';
import { beforeEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Modal,
  ToastProvider,
  appointmentStatusBadge,
  formatStatusLabel,
  useToast,
} from '../index';

// A flow that spans components — patient card, confirm dialog, toast — the way
// the EHR composes them. No single story renders this; a Vitest test can.
function DischargeScreen() {
  const [status, setStatus] = useState<'in-office' | 'completed'>('in-office');
  const [confirming, setConfirming] = useState(false);
  const toast = useToast();

  return (
    <>
      <Card padding="md">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--cc-space-4)', flexWrap: 'wrap' }}>
          <Avatar name="Alice Smith" size="lg" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 style={{ margin: 0, fontSize: 'var(--cc-text-xl)' }}>Alice Smith</h2>
            <p style={{ margin: 0, color: 'var(--cc-text-secondary)' }}>CC-010482 · 03/14/1985 · 41 · Female</p>
          </div>
          <Badge variant={appointmentStatusBadge(status)} dot>
            {formatStatusLabel(status)}
          </Badge>
          {status === 'in-office' && (
            <Button size="sm" onClick={() => setConfirming(true)}>
              Discharge
            </Button>
          )}
        </div>
      </Card>
      <Modal
        open={confirming}
        title="Discharge Alice Smith?"
        confirmLabel="Discharge"
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          setStatus('completed');
          toast.push('Alice Smith discharged', 'success');
        }}
      >
        The encounter closes and the patient leaves the tracking board.
      </Modal>
    </>
  );
}

// The same flow across theme × viewport: four tests, each with three snapshots,
// from one test body.
const variants = [
  { theme: 'light', viewport: 'desktop', width: 1280, height: 800 },
  { theme: 'dark', viewport: 'desktop', width: 1280, height: 800 },
  { theme: 'light', viewport: 'mobile', width: 375, height: 812 },
  { theme: 'dark', viewport: 'mobile', width: 375, height: 812 },
] as const;

beforeEach(() => {
  document.documentElement.removeAttribute('data-theme');
});

// Each takeSnapshot() follows an assertion on the state it captures, so a
// snapshot is never taken before the UI has settled. The end of the test is
// captured too, even when an assertion fails: the reviewer sees where it stopped.
test.for(variants)('discharge a patient ($theme, $viewport)', async ({ theme, width, height }) => {
  await page.viewport(width, height);
  document.documentElement.dataset.theme = theme;

  const screen = await render(<DischargeScreen />, { wrapper: ToastProvider });
  await expect.element(screen.getByRole('button', { name: 'Discharge' })).toBeVisible();
  await takeSnapshot('in office');

  await screen.getByRole('button', { name: 'Discharge' }).click();
  const dialog = screen.getByRole('dialog', { name: 'Discharge Alice Smith?' });
  await expect.element(dialog).toBeVisible();
  await takeSnapshot('confirm dialog');

  await dialog.getByRole('button', { name: 'Discharge' }).click();
  await expect.element(screen.getByRole('status')).toHaveTextContent('Alice Smith discharged');
  await expect.element(screen.getByText('Completed')).toBeVisible();
});
