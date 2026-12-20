import { test, expect, takeSnapshot, signIn } from '../../support/fixtures';
import { EHR_URL, PASSWORD, WORKFLOW_PATIENT, authFile, uniqueTag } from '../../support/env';
import { REQUIRES, skipUnlessServing } from '../../support/version';
import type { Page } from '@playwright/test';

// A patient's workflows completed end to end, saving real data.
//
// These write to the environment they run against, as WORKFLOW_PATIENT rather
// than the prefilled demo patient, whose pages the read-only tests snapshot.
// Each run books a visit (completes its paperwork, then cancels it), starts a
// message thread and replies to it, requests a refill, and pays $1.00 toward
// the balance. The records are left in place: staging is not reset and the API
// has no delete, so this patient's history grows with every run and the
// balance falls by $1.00 each time. Text the workflows enter carries a per-run
// tag (see uniqueTag) so concurrent runs find their own records. Not tagged
// @smoke, so production never runs them.
//
// No automatic Chromatic snapshot: the final pages show per-run data. The one
// explicit snapshot is the booking confirmation, whose per-run ticket is
// ignored (playwright.config.ts).
test.use({ storageState: { cookies: [], origins: [] }, disableAutoSnapshot: true });

// Booking from the home page needs the service catalog readable by patients.
test.beforeEach(async ({ browser }) => {
  await skipUnlessServing(browser, REQUIRES.workflowApi);
});

/** Signs in as the workflow patient, typing over whatever the email field holds. */
async function signInAsWorkflowPatient(page: Page) {
  await page.goto('/login');
  await signIn(page, WORKFLOW_PATIENT.email, PASSWORD);
  await expect(page.getByRole('heading', { level: 1, name: new RegExp(`^Hi ${WORKFLOW_PATIENT.firstName}\\.`) })).toBeVisible();
  await expect(page.getByRole('banner')).toContainText(`${WORKFLOW_PATIENT.firstName} ${WORKFLOW_PATIENT.lastName}`);
}

function goTo(page: Page, section: string) {
  return page.getByRole('navigation', { name: 'Patient portal' })
    .getByRole('link', { name: new RegExp(`^${section}`) })
    .click();
}

function toast(page: Page, text: string | RegExp) {
  return page.getByRole('status').filter({ hasText: text });
}

/**
 * Today as the payment history formats dates ("Dec 19, 2026"), both in the
 * browser's timezone and in UTC: the payment is dated by the API, so near
 * midnight the two can differ.
 */
function paymentDays(page: Page) {
  return page.evaluate(() => {
    const options = { month: 'short', day: 'numeric', year: 'numeric' } as const;
    const now = new Date();
    return [...new Set([now.toLocaleDateString('en-US', options), now.toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })])];
  });
}

/** Answers for each intake questionnaire, keyed by its title. */
const PAPERWORK: Record<string, (page: Page, tag: string) => Promise<void>> = {
  'Consent Forms': async (page) => {
    // The checkboxes are styled through their labels, so click the labels as people do.
    for (const consent of ['I agree to the HIPAA Notice of Privacy Practices', 'I agree to financial responsibility terms']) {
      await page.getByText(consent, { exact: true }).click();
      await expect(page.getByRole('checkbox', { name: consent })).toBeChecked();
    }
  },
  'Contact Information': async (page) => {
    await page.getByLabel('Mobile Phone').fill(WORKFLOW_PATIENT.phone);
    await page.getByLabel('Email').fill(WORKFLOW_PATIENT.email);
    await page.getByLabel('Street Address').fill('48 Oak Avenue');
    await page.getByLabel('City').fill('Springfield');
    await page.getByLabel('State').fill('IL');
    await page.getByLabel('ZIP Code').fill('62704');
  },
  Insurance: async (page, tag) => {
    await page.getByLabel('Insurance Company').fill('Prairie Mutual Health');
    await page.getByLabel('Member ID').fill(tag);
    await page.getByLabel('Group Number').fill('GRP-200');
    await page.getByLabel('Subscriber Name').fill(`${WORKFLOW_PATIENT.firstName} ${WORKFLOW_PATIENT.lastName}`);
  },
  'Medical History': async (page) => {
    await page.getByLabel('Allergies (list each, or "None")').fill('None');
    await page.getByLabel('Current Medications').fill('Atorvastatin 20mg nightly');
    await page.getByLabel('Medical Conditions').fill('High cholesterol');
    await page.getByLabel('Past Surgeries').fill('None');
  },
};

test('a patient books a visit the EHR can see, completes its paperwork, then cancels it', async ({ page, browser }, testInfo) => {
  test.slow();
  const tag = uniqueTag();
  let visitId = '';

  // The clinic's side of the same visit, in the EHR, signed in as staff.
  const ehrContext = await browser.newContext({ baseURL: EHR_URL, storageState: authFile('admin') });
  const ehr = await ehrContext.newPage();
  async function expectVisitInEhr(status: string) {
    await ehr.goto(`/visit/${visitId}`);
    await expect(ehr.getByRole('heading', { level: 1, name: 'Visit details' })).toBeVisible();
    const header = ehr.getByRole('region', { name: 'Patient' });
    await expect(header.getByRole('heading', { name: `${WORKFLOW_PATIENT.firstName} ${WORKFLOW_PATIENT.lastName}` })).toBeVisible();
    await expect(header.getByText(status, { exact: true })).toBeVisible();
    await expect(ehr.getByText('Annual physical').first()).toBeVisible();
  }

  try {
    await test.step('sign in', async () => {
      await signInAsWorkflowPatient(page);
    });

    await test.step('book an in-person visit from the home page', async () => {
      const next = page.getByRole('button', { name: 'Continue' });
      await page.getByRole('button', { name: 'Book a visit' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'How would you like to be seen?' })).toBeVisible();
      await expect(page.getByRole('radio', { name: 'In person' })).toBeChecked();
      await next.click();
      await expect(page.getByRole('heading', { level: 1, name: 'What do you need care for?' })).toBeVisible();
      await page.getByRole('button', { name: /^Annual Physical/ }).click();

      await expect(page.getByRole('heading', { level: 1, name: 'Book an in-person visit' })).toBeVisible();
      await page.getByLabel('Reason for visit').selectOption('Annual physical');
      await page.getByLabel('Preferred location').selectOption('Main Clinic');
      await next.click();

      // Open times are grouped by day; take the first one offered.
      await expect(page.getByRole('heading', { level: 1, name: 'Choose a time' })).toBeVisible();
      await page.getByRole('region').first().getByRole('listitem').first().getByRole('button').click();
      await expect(page.getByRole('status').filter({ hasText: /^Selected: / })).toBeVisible();
      await next.click();

      await expect(page.getByRole('heading', { level: 1, name: 'Your details' })).toBeVisible();
      // The details start from the signed-in account; the rest is typed.
      await expect(page.getByLabel('First name')).toHaveValue(WORKFLOW_PATIENT.firstName);
      await expect(page.getByLabel('Last name')).toHaveValue(WORKFLOW_PATIENT.lastName);
      await page.getByLabel('Date of birth').fill(WORKFLOW_PATIENT.dateOfBirth);
      await page.getByLabel('Phone (optional)').fill(WORKFLOW_PATIENT.phone);
      await next.click();

      await expect(page.getByRole('heading', { level: 1, name: 'Review your visit' })).toBeVisible();
      await expect(page.getByRole('region', { name: 'Your visit' })).toContainText('Annual physical');
      await page.getByRole('button', { name: 'Confirm visit' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Your visit is booked' })).toBeVisible();
      // The booked-visit ticket (time, clinician, reference) differs every run
      // and is ignored in the snapshot (playwright.config.ts).
      await takeSnapshot(page, 'visit booked', testInfo);
    });

    await test.step('the new visit is upcoming and needs paperwork', async () => {
      await page.getByRole('button', { name: 'View visit' }).click();
      await expect(page).toHaveURL(/\/visits\/[^/]+$/);
      visitId = new URL(page.url()).pathname.split('/').pop()!;
      await expect(page.getByRole('heading', { level: 1, name: 'Annual physical' })).toBeVisible();
      await expect(page.getByText('Prebooked', { exact: true })).toBeVisible();
      await expect(page.getByRole('heading', { level: 2, name: 'Paperwork' })).toBeVisible();
    });

    await test.step('the clinic sees the booking in the EHR', async () => {
      await expectVisitInEhr('Prebooked');
    });

    await test.step('complete every intake form', async () => {
      await page.getByRole('button', { name: 'Complete paperwork' }).click();
      for (let i = 0; i < Object.keys(PAPERWORK).length; i++) {
        const heading = page.getByRole('heading', { level: 1 });
        await expect(heading).toHaveText(new RegExp(`^(${Object.keys(PAPERWORK).join('|')})$`));
        const title = (await heading.textContent())!.trim();
        await PAPERWORK[title](page, tag);
        await page.getByRole('button', { name: /^(Save and continue|Submit and finish)$/ }).click();
        await expect(heading).not.toHaveText(title);
      }
      await expect(page).toHaveURL(new RegExp(`/visits/${visitId}$`));
      // Every form is done, so the visit offers the paperwork to view, not to complete.
      await expect(page.getByRole('button', { name: 'View paperwork' })).toBeVisible();
      await expect(page.getByText('To do', { exact: true })).toHaveCount(0);
    });

    await test.step('cancel the visit', async () => {
      await page.getByRole('button', { name: 'Cancel visit' }).click();
      await page.getByText('I understand this cannot be undone', { exact: true }).click();
      await page.getByRole('button', { name: 'Continue' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Cancel this visit?' })).toBeVisible();
      await page.getByRole('button', { name: 'Cancel this visit' }).click();
      await expect(page).toHaveURL(/\/visits$/);
      await page.goto(`/visits/${visitId}`);
      await expect(page.getByText('Cancelled', { exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Cancel visit' })).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Check in' })).toHaveCount(0);
    });

    await test.step('the clinic sees the cancellation in the EHR', async () => {
      await expectVisitInEhr('Cancelled');
    });
  } finally {
    await ehrContext.close();
  }
});

test('a patient messages the care team and replies in the thread', async ({ page }) => {
  const tag = uniqueTag();
  const subject = `Question about my cholesterol results (${tag})`;

  await signInAsWorkflowPatient(page);
  await goTo(page, 'Messages');
  await page.getByRole('button', { name: 'New message' }).click();
  await page.getByLabel('Subject').fill(subject);
  await page.getByLabel('Message').fill('Should I change my statin dose after the latest lipid panel?');
  await page.getByRole('button', { name: 'Send message' }).click();

  await expect(toast(page, 'Message sent')).toBeVisible();
  await expect(page).toHaveURL(/\/messages\/[^/]+$/);
  await expect(page.getByRole('heading', { level: 1, name: subject })).toBeVisible();
  await expect(page.getByText('Should I change my statin dose after the latest lipid panel?')).toBeVisible();

  await page.getByLabel('Reply').fill('Also, do I need to fast before the next draw?');
  await page.getByRole('button', { name: 'Send reply' }).click();
  await expect(toast(page, 'Reply sent')).toBeVisible();
  await expect(page.getByText('Also, do I need to fast before the next draw?')).toBeVisible();

  await page.getByRole('button', { name: 'Back to inbox' }).click();
  await expect(page.getByRole('row', { name: new RegExp(tag) })).toBeVisible();
});

test('a patient requests a medication refill', async ({ page }) => {
  const note = `Running low — ${uniqueTag()}`;
  await signInAsWorkflowPatient(page);
  await goTo(page, 'Medications');
  await page.goto('/medications/refill');
  await expect(page.getByRole('heading', { level: 1, name: 'Request a refill' })).toBeVisible();
  await page.getByLabel('Medication').selectOption({ label: 'Atorvastatin' });
  await expect(page.getByLabel('Dosage')).not.toHaveValue('');
  await page.getByLabel('Notes (optional)').fill(note);
  const sent = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/refill') && r.ok());
  await page.getByRole('button', { name: 'Submit request' }).click();
  await sent;

  await expect(toast(page, 'Refill request submitted')).toBeVisible();
  await expect(page).toHaveURL(/\/medications$/);
  await expect(page.getByRole('listitem', { name: /^Atorvastatin/ }).or(page.getByRole('region', { name: /^Atorvastatin/ })))
    .toContainText('Refill requested');
});

test('a patient pays toward their balance', async ({ page }) => {
  await signInAsWorkflowPatient(page);
  await goTo(page, 'Billing');
  await expect(page.getByRole('heading', { level: 1, name: 'Billing' })).toBeVisible();
  const balanceText = page.getByRole('region', { name: 'Balance due' }).getByText(/^\$[\d,]+\.\d{2}$/);
  const before = Number((await balanceText.textContent())!.replace(/[$,]/g, ''));
  test.skip(before < 1, 'no balance left to pay on this environment');

  await page.getByRole('button', { name: 'Pay balance' }).click();
  await expect.poll(async () => Number(await page.getByLabel('Amount').inputValue())).toBe(before);
  await page.getByLabel('Amount').fill('1');
  await page.getByRole('button', { name: 'Submit payment' }).click();

  await expect(toast(page, 'Payment of $1.00 recorded')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Submit payment' })).toBeHidden();
  const days = (await paymentDays(page)).map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  await expect(page.getByRole('row', { name: new RegExp(`^(${days.join('|')}) \\$1\\.00`) }).first()).toBeVisible();
  // Other runs may pay at the same time, so only check that it went down.
  await expect.poll(async () => Number((await balanceText.textContent())!.replace(/[$,]/g, ''))).toBeLessThan(before);
});
