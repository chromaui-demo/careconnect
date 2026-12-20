import { test, expect, takeSnapshot, signIn } from '../../support/fixtures';
import { PASSWORD, USERS, uniqueTag } from '../../support/env';
import { REQUIRES, skipUnlessServing } from '../../support/version';
import {
  ENCOUNTER_PATIENT, ENCOUNTER_REASON, bookVisitNow, closeVisit, encounterPatientId, staffApi,
} from '../../support/api';
import type { APIRequestContext } from '@playwright/test';

// A clinician's work completed end to end, saving real data. Not tagged
// @smoke, so production never runs these.
//
// The encounter test is deterministic: it charts the same patient every run
// (ENCOUNTER_PATIENT, created once per environment) on a visit booked through
// the API, so the charted encounter looks identical each time and is captured
// for Chromatic. Only the clinician's work goes through the UI. The
// registration test has to create a new patient, so it sends no snapshot.
test.use({ storageState: { cookies: [], origins: [] }, disableAutoSnapshot: true });

let api: APIRequestContext;
const openVisits: string[] = [];

test.beforeEach(async ({ browser }) => {
  // Chart saving and walk-in registration need api 1.1.1.
  await skipUnlessServing(browser, REQUIRES.workflowApi);
  api = await staffApi();
});

test.afterEach(async () => {
  // A run that failed part-way still leaves its visit closed, so the patient
  // never lingers on the tracking board's in-office queue.
  for (const visitId of openVisits.splice(0)) await closeVisit(api, visitId);
  await api?.dispose();
});

test('a clinician checks in a booked patient, charts the encounter and signs it', async ({ page }, testInfo) => {
  test.slow();
  const patient = `${ENCOUNTER_PATIENT.firstName} ${ENCOUNTER_PATIENT.lastName}`;
  const visit = await bookVisitNow(api, await encounterPatientId(api));
  openVisits.push(visit.id);
  // The board shows the visit's time in the browser's timezone; with the
  // patient's name it picks out this run's visit from any other run's. The
  // patient's MRN and age sit between the two in the row's name.
  const time = await page.evaluate((iso) => new Date(iso).toLocaleTimeString('en-US',
    { hour: 'numeric', minute: '2-digit' }), visit.scheduledTime);
  const row = page.getByRole('row', { name: new RegExp(`^${patient} .* ${time} `) });
  const sections = page.getByRole('navigation', { name: 'Chart sections' });

  /** Fills an autosaving chart field and waits until the API has saved it. */
  async function chartField(label: string, value: string) {
    const field = page.getByRole('textbox', { name: label, exact: true });
    await field.fill(value);
    const saved = page.waitForResponse((r) => r.url().includes('/chart-data') && r.ok());
    await field.blur();
    await saved;
  }

  await test.step('sign in as staff', async () => {
    await page.goto('/login');
    await signIn(page, USERS.admin, PASSWORD);
    await expect(page.getByRole('heading', { level: 1, name: 'Tracking board' })).toBeVisible();
  });

  await test.step('check the patient in from the tracking board', async () => {
    // Filters apply as they change.
    await page.getByRole('searchbox', { name: 'Search patients' }).fill(ENCOUNTER_PATIENT.lastName);
    await page.getByRole('tab', { name: /^Prebooked/ }).click();
    const checkedIn = page.waitForRequest((r) => r.url().includes(`/appointments/${visit.id}/check-in`));
    await row.getByRole('button', { name: 'Check in' }).click();
    await checkedIn; // the row clicked was this run's visit
    await expect(page.getByRole('status').filter({ hasText: `${patient} checked in at` })).toBeVisible();
  });

  await test.step('start the encounter', async () => {
    await page.getByRole('tab', { name: /^In office/ }).click();
    await row.getByRole('button', { name: 'Start encounter' }).click();
    await expect(page).toHaveURL(new RegExp(`/encounter/${visit.id}$`));
    await expect(page.getByRole('heading', { level: 1, name: patient })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Chief complaint' })).toHaveValue(ENCOUNTER_REASON);
  });

  await test.step('chart the HPI, allergies, medications, assessment and plan', async () => {
    await chartField('History of present illness', 'Three days of sore throat and low-grade fever.');

    await sections.getByRole('button', { name: /^Allergies/ }).click();
    await page.getByLabel('Substance').fill('Penicillin');
    await page.getByLabel('Reaction').fill('Hives');
    await page.getByLabel('Severity').selectOption('Moderate');
    const allergySaved = page.waitForResponse((r) => r.url().includes('/chart-data') && r.ok());
    await page.getByRole('button', { name: 'Add allergy' }).click();
    await allergySaved;
    // The allergy note in the encounter header reflects the saved list.
    await expect(page.getByRole('note', { name: 'Allergies' })).toContainText('Penicillin');

    await sections.getByRole('button', { name: /^Medications/ }).click();
    await chartField('Current medications', 'Ibuprofen 400 mg every 6 hours as needed');

    await sections.getByRole('button', { name: /^Assessment & plan/ }).click();
    await chartField('Assessment', 'Acute pharyngitis');
    await chartField('Plan', 'Rapid strep test; fluids and rest; return if worse');
  });

  await test.step('order a lab and send a prescription', async () => {
    await sections.getByRole('button', { name: /^Labs/ }).click();
    await page.getByRole('combobox', { name: 'Test' }).fill('rapid strep');
    await page.getByRole('option', { name: /^Rapid strep A antigen/ }).click();
    await page.getByRole('button', { name: 'Order test' }).click();
    await expect(page.getByRole('row', { name: /Rapid strep A antigen/ })).toBeVisible();

    // A macrolide, so the recorded penicillin allergy raises no conflict.
    await sections.getByRole('button', { name: /^eRx/ }).click();
    await page.getByRole('combobox', { name: 'Medication' }).fill('Azithromycin');
    await page.getByRole('option', { name: /^Azithromycin/ }).click();
    await page.getByLabel('Dose').fill('250 mg');
    await page.getByLabel('Route').selectOption('By mouth');
    await page.getByLabel('Frequency').selectOption('Once daily');
    await page.getByLabel('Quantity').fill('6');
    await page.getByRole('button', { name: 'Review prescription' }).click();
    await page.getByRole('button', { name: 'Send prescription' }).click();
    await expect(page.getByRole('row', { name: /Azithromycin/ })).toBeVisible();
  });

  await test.step('capture the note ready to sign', async () => {
    // The review lists what was charted without save or order times, so it
    // looks the same every run.
    await page.getByRole('button', { name: 'Review and sign' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Review note' })).toBeVisible();
    await expect(page.getByText('Complete these before signing')).toHaveCount(0);
    await takeSnapshot(page, 'note ready to sign', testInfo);
  });

  await test.step('sign the note', async () => {
    await page.getByRole('button', { name: 'Sign note' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Note signed.' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Signed note' })).toBeVisible();
  });

  await test.step('the visit is completed and closed to further charting', async () => {
    await page.goto('/visits');
    await page.getByRole('searchbox', { name: 'Search patients' }).fill(ENCOUNTER_PATIENT.lastName);
    await page.getByRole('tab', { name: /^Completed/ }).click();
    await expect(row).toBeVisible();
    await page.goto(`/visit/${visit.id}`);
    const header = page.getByRole('region', { name: 'Patient' });
    await expect(header.getByRole('heading', { name: patient })).toBeVisible();
    await expect(header.getByText('Completed', { exact: true })).toBeVisible();
    // A completed visit opens its signed note read-only; it can't be started again.
    await expect(page.getByRole('button', { name: 'Open encounter' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start encounter' })).toHaveCount(0);
  });

  await test.step('the chart lists the completed visit', async () => {
    await page.getByRole('button', { name: 'Patient chart' }).click();
    await expect(page.getByRole('heading', { level: 1, name: patient })).toBeVisible();
    await expect(page.getByText(ENCOUNTER_REASON).first()).toBeVisible();
  });
});

test('a clinician registers a walk-in, who is waiting in the office and searchable', async ({ page, browser }) => {
  // Finding the new patient relies on patient search that never shows stale results.
  await skipUnlessServing(browser, REQUIRES.ehrPatientSearch);
  const lastName = uniqueTag();
  const patient = `Qa ${lastName}`;

  await page.goto('/login');
  await signIn(page, USERS.admin, PASSWORD);
  await page.getByRole('button', { name: 'New walk-in' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'New walk-in' })).toBeVisible();
  // The radio input is styled through its label, so click the label as people do.
  await page.getByText('New patient', { exact: true }).click();
  await expect(page.getByRole('radio', { name: 'New patient' })).toBeChecked();
  await page.getByLabel('First name').fill('Qa');
  await page.getByLabel('Last name').fill(lastName);
  await page.getByLabel('Date of birth').fill('1990-06-15');
  await page.getByLabel('Sex').selectOption('Female');
  await page.getByLabel('Reason for visit').fill('Twisted ankle');
  await page.getByLabel('Location').selectOption('Main Clinic');
  await page.getByLabel('Provider').selectOption({ index: 1 });
  await page.getByRole('button', { name: 'Create walk-in' }).click();

  await expect(page).toHaveURL(/\/visit\/[^/]+$/);
  openVisits.push(new URL(page.url()).pathname.split('/').pop()!);
  const header = page.getByRole('region', { name: 'Patient' });
  await expect(header.getByRole('heading', { name: patient })).toBeVisible();
  await expect(header.getByText('In office', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start encounter' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Patients', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search patients' }).fill(lastName);
  await expect(page.getByRole('row')).toHaveCount(2); // header + the one match
  await expect(page.getByRole('row', { name: new RegExp(patient) })).toBeVisible();
});
