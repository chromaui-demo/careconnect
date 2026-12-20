import { test, expect, signIn, signInWithPrefilledAccount, signInWithPrefilledEmail } from '../../support/fixtures';
import { DEPLOYED, PASSWORD, PREFILLED_USER, USERS } from '../../support/env';
import { REQUIRES, deployedVersionLine, skipUnlessServing } from '../../support/version';

// These start signed out: they exercise the login form and the route guard.
test.use({ storageState: { cookies: [], origins: [] } });

test('a patient can sign in to the Portal', { tag: '@smoke' }, async ({ page, baseURL }) => {
  await page.goto('/login');
  await signIn(page, USERS.patient, PASSWORD);
  await expect(page).toHaveURL(new URL('/', baseURL).toString());
  // A positive check that the home page rendered: the URL alone would also
  // match a route that crashed to a blank page.
  await expect(page.getByRole('heading', { level: 1, name: /^Hi Alice\./ })).toBeVisible();
});

test.describe('prefilled account', () => {
  // Ends signed in on the home page, which the test above captures.
  test.use({ disableAutoSnapshot: true });

  test('the form arrives prefilled, so patients type only the password', { tag: '@smoke' }, async ({ page, browser }) => {
    await skipUnlessServing(browser, REQUIRES.prefilledPortalLogin);
    await page.goto('/login');
    await expect(page.getByLabel('Email address')).toHaveAttribute('placeholder', PREFILLED_USER.portal);
    await expect(page.getByText(`Demo: ${PREFILLED_USER.portal}`)).toBeVisible();
    await signInWithPrefilledEmail(page, PREFILLED_USER.portal, PASSWORD);
    await expect(page.getByRole('heading', { level: 1, name: /^Hi Alice\./ })).toBeVisible();
  });

  test('patients sign in to the prefilled account without its password', { tag: '@smoke' }, async ({ page, browser }) => {
    await skipUnlessServing(browser, REQUIRES.demoSignInApi, REQUIRES.demoSignInPortal);
    await page.goto('/login');
    await signInWithPrefilledAccount(page, PREFILLED_USER.portal);
    await expect(page.getByRole('heading', { level: 1, name: /^Hi Alice\./ })).toBeVisible();
  });
});

test('a wrong password is rejected with an error', async ({ page }) => {
  await page.goto('/login');
  await signIn(page, USERS.patient, `${PASSWORD}-wrong`);
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

// These end on the plain login page, which the test above already captures
// with its error state, so they send no snapshot to Chromatic.
test.describe('ending on the login page', () => {
  test.use({ disableAutoSnapshot: true });

  test('signed-out visitors are sent to the login page', async ({ page }) => {
    await page.goto('/medications');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
  });

  test('the Portal build just deployed is the one serving', { tag: '@smoke' }, async ({ page }) => {
    test.skip(DEPLOYED.unit !== 'portal', 'only checked when this run deployed the Portal');
    await page.goto('/login');
    await expect(page.getByText(deployedVersionLine())).toBeVisible();
  });

  // Signs in afresh rather than reusing the saved patient session: signing out
  // revokes the session on the server, which would sign out every other test
  // that shares it.
  test('signing out ends the session', async ({ page }) => {
    await page.goto('/login');
    await signIn(page, USERS.patient, PASSWORD);
    await expect(page.getByRole('heading', { level: 1, name: /^Hi Alice\./ })).toBeVisible();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto('/visits');
    await expect(page).toHaveURL(/\/login$/);
  });
});
