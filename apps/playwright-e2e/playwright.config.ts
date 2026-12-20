import { execFileSync } from 'node:child_process';
import { defineConfig, devices } from '@playwright/test';
import type { ChromaticConfig } from '@chromatic-com/playwright';
import { EHR_URL, PORTAL_URL } from './support/env';

/**
 * The demo data is dated by the API server's calendar day, so the browser runs
 * in the server's time zone: otherwise a runner in UTC would see "today" as a
 * different day from the clinic's for several hours. Read once, synchronously
 * (the config cannot await); an older API without the field leaves the
 * browser's own zone.
 */
function serverTimeZone(): string | undefined {
  try {
    const zone = execFileSync(
      process.execPath,
      ['-e', `fetch(process.argv[1]).then((r) => r.json()).then((b) => process.stdout.write(b.timeZone ?? ''))`, `${EHR_URL}/api/health`],
      { encoding: 'utf8', timeout: 10_000 },
    ).trim();
    return zone || undefined;
  } catch {
    return undefined;
  }
}
const timezoneId = process.env.E2E_TIME_ZONE || serverTimeZone();

/**
 * End-to-end suite for a deployed CareConnect stack (EHR, Portal and the API
 * behind them). deploy-environment.yml runs all of it against staging as the
 * gate to production, and only the @smoke-tagged tests against production
 * after the production deploy. See README.md.
 */
export default defineConfig<ChromaticConfig>({
  testDir: './tests',
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // One retry absorbs a transient blip on a shared environment (another unit
  // restarting mid-run); the report marks such tests "flaky" rather than
  // hiding them. A test that fails twice fails the gate.
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [['github'], ['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/junit.xml' }]]
    : [['list'], ['html', { open: 'on-failure' }]],
  use: {
    ...devices['Desktop Chrome'],
    // Draw animated UI in its final state, in the test browser and in
    // Chromatic's capture, so a snapshot never catches a chart mid-animation.
    // The design system's charts skip their animation under reduced motion.
    contextOptions: { reducedMotion: 'reduce' },
    prefersReducedMotion: 'reduce',
    timezoneId,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    // Chromatic: ignore what changes with every deploy rather than with the UI.
    // The login screens print the app and design-system versions, and the
    // tracking board's tab counts and summary grow as the workflow tests add
    // visits. The EHR header clock and the board's live wait times change by
    // the minute, and the portal's booked-visit ticket names each run's own
    // time and reference.
    ignoreSelectors: [
      '.cc-login-screen__version',
      '.cc-tabs__count',
      '.cc-board__zones',
      '.cc-waitbar',
      '.ehr-clock__text',
      '.portal-ticket',
    ],
    disableAutoSnapshot: process.env.CHROMATIC_SNAPSHOTS === 'off',
  },
  projects: [
    // Signs each role in once and saves its session for the browser projects.
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    { name: 'api', testDir: './tests/api', use: { baseURL: EHR_URL } },
    { name: 'ehr', testDir: './tests/ehr', testIgnore: /workflows\.spec\.ts/, dependencies: ['setup'], use: { baseURL: EHR_URL } },
    { name: 'portal', testDir: './tests/portal', testIgnore: /workflows\.spec\.ts/, dependencies: ['setup'], use: { baseURL: PORTAL_URL } },
    // The workflows save data, so they start only after every read-only test
    // has finished and captured its page. Otherwise a visit or payment made
    // mid-run could show up in another test's snapshot. If a read-only test
    // fails, Playwright skips these; the gate has failed by then anyway.
    { name: 'ehr-workflows', testDir: './tests/ehr', testMatch: /workflows\.spec\.ts/, dependencies: ['ehr', 'portal'], use: { baseURL: EHR_URL } },
    { name: 'portal-workflows', testDir: './tests/portal', testMatch: /workflows\.spec\.ts/, dependencies: ['ehr', 'portal'], use: { baseURL: PORTAL_URL } },
  ],
});
