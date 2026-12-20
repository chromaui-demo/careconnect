import { test, expect } from '../../support/fixtures';
import { authFile } from '../../support/env';

// Read-only on purpose: these capture the prefilled demo patient's pages for
// Chromatic, so they must look the same from run to run. The workflow tests
// that book, message and pay do so as a different patient.
test.use({ storageState: authFile('patient') });

// Visits, Medications and Results open with a sentence about the patient's own
// data ("Your next visit is …"), so those headings are matched loosely.
const SECTIONS = [
  { link: 'Visits', path: '/visits', heading: /visit/i },
  { link: 'Medications', path: '/medications', heading: /medication/i },
  { link: 'Results', path: '/results', heading: /\S/ },
  { link: 'Messages', path: '/messages', heading: 'Messages' },
  { link: 'Billing', path: '/bills', heading: 'Billing' },
];

for (const section of SECTIONS) {
  test(`a patient can open ${section.link}`, async ({ page }) => {
    await page.goto('/');
    const link = page
      .getByRole('navigation', { name: 'Patient portal' })
      .getByRole('link', { name: new RegExp(`^${section.link}`) });
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${section.path}$`));
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { level: 1, name: section.heading })).toBeVisible();
  });
}
