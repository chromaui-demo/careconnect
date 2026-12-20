import { test, expect } from '../../support/fixtures';
import { authFile } from '../../support/env';
import type { Page } from '@playwright/test';
import { expectTrackingBoardReady } from '../../support/pages';
import { REQUIRES, skipUnlessServing } from '../../support/version';

/**
 * Waits until the Claims page's two charts are drawn, so the snapshot shows
 * them finished. The chart library loads on its own after the page, and the
 * charts size themselves once laid out. With reduced motion on (see
 * playwright.config.ts) the bars are drawn in the same pass as the axes. The
 * drawn chart is hidden from assistive technology (each chart carries a data
 * table for screen readers instead), so this waits on the chart library's own
 * classes rather than on roles.
 */
async function expectClaimsChartsDrawn(page: Page) {
  const chart = (title: string) =>
    page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: title, exact: true }) });
  const monthly = chart('Billed charges and payments received, by month');
  const byPayer = chart('Billed charges by payer');
  // Each y-axis starts at $0 once its chart is laid out.
  for (const drawn of [monthly, byPayer]) {
    await expect(drawn.locator('.recharts-cartesian-axis-tick-value', { hasText: /^\$0$/ })).toBeVisible();
  }
  // The monthly chart's legend names its three series.
  await expect(monthly.locator('.recharts-legend-item')).toHaveCount(3);
}

// What each staff role can reach. Billing is role-gated
// (apps/ehr/src/pages/billing/permissions.ts): Billing and Administrator can
// edit, Manager can only view, everyone else is redirected to the tracking
// board.

test.describe('billing user', () => {
  test.use({ storageState: authFile('billing') });

  test('can work claims', async ({ page }) => {
    await page.goto('/billing/claims');
    await expect(page.getByRole('heading', { level: 1, name: 'Claims' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create claim' }).first()).toBeVisible();
    await expectClaimsChartsDrawn(page);
  });
});

test.describe('manager', () => {
  test.use({ storageState: authFile('manager') });

  test('can view claims but not create them', async ({ page }) => {
    await page.goto('/billing/claims');
    await expect(page.getByRole('heading', { level: 1, name: 'Claims' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create claim' })).toHaveCount(0);
    await expectClaimsChartsDrawn(page);
  });

  test('is turned away from the new-claim form', async ({ page }) => {
    await page.goto('/billing/claims/new');
    await expect(page).toHaveURL(/\/visits$/);
    await expectTrackingBoardReady(page);
  });
});

test.describe('clinical staff', () => {
  test.use({ storageState: authFile('staff') });

  test('have no billing section', async ({ page }) => {
    await page.goto('/visits');
    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    await expect(nav.getByRole('link', { name: /^Tracking board/ })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Billing', exact: true })).toHaveCount(0);
    await page.goto('/billing/claims');
    await expect(page).toHaveURL(/\/visits$/);
    await expectTrackingBoardReady(page);
  });

  test.describe('filters', () => {
    // Ends on the tracking board, which the test above already captures.
    test.use({ disableAutoSnapshot: true });

    test('can filter the tracking board by provider and location', async ({ page, browser }) => {
      await skipUnlessServing(browser, REQUIRES.staffBoardFiltersApi, REQUIRES.staffBoardFiltersEhr);
      // Every date: the board opens on today, and a long-running environment's demo
      // visits are dated from when it was seeded, so today can be empty.
      await page.goto('/visits?date=all');
      await expectTrackingBoardReady(page);
      await expect(page.getByLabel('Location').getByRole('option', { name: 'Main Clinic' })).toBeAttached();
      const providers = page.getByRole('combobox', { name: 'Provider' });
      await expect(providers.getByRole('option', { name: 'Dr. Maya Chen' })).toBeAttached();

      await providers.selectOption('Dr. Maya Chen');
      await expect(page.getByRole('row', { name: /Dr\. Maya Chen/ }).first()).toBeVisible();
      await expect(page.getByRole('row', { name: /Dr\. Samuel Okafor/ })).toHaveCount(0);
    });
  });
});
