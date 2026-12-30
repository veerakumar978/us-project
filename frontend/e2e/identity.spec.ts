import { expect, test } from '@playwright/test';
import { DEMO_PASSWORD, expectGoodPage, newEmail, signIn } from './helpers';

const heading = (name: string) => ({ level: 1, name }) as const;

test('one person registers, verifies, sets up a profile, edits it and signs out', async ({
  page,
}) => {
  const email = newEmail();
  const password = 'violet-harbor-lantern-42';
  await page.goto('/');
  await expectGoodPage(page);
  await page.getByRole('main').getByRole('link', { name: 'Create account' }).click();
  await expect(page.getByRole('main')).toBeFocused();

  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('alert')).toBeFocused();
  await expectGoodPage(page);
  await page.getByLabel('Full name').fill('Ana Lee');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page.getByRole('heading', heading('Verify your account'))).toBeVisible();
  await expect(page.getByText('No email was sent.')).toBeVisible();
  await expectGoodPage(page);
  const shown = page.getByText(/^\d{6}$/);
  const code = (await shown.textContent())!;
  await page.getByLabel('6-digit code').fill(code === '111111' ? '222222' : '111111');
  await page.getByRole('button', { name: 'Verify' }).click();
  await expect(page.getByRole('alert')).toContainText('not correct');
  await page.goto('/profile'); // not possible before verification, and the shown code is lost
  await expect(page).toHaveURL('/verify');
  await page.getByRole('button', { name: 'Get a new demo code' }).click();
  await page.getByLabel('6-digit code').fill((await shown.textContent())!);
  await page.getByRole('button', { name: 'Verify' }).click();

  await expect(page.getByRole('group', { name: 'Step 1 of 3' })).toBeVisible();
  await expectGoodPage(page);
  await page.getByLabel(/Headline/).fill('Data analyst');
  await page.getByLabel(/City/).fill('Reno');
  await page.getByLabel(/State/).selectOption('Nevada');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('group', { name: 'Step 2 of 3' })).toBeVisible();
  await expectGoodPage(page);

  // Leaves after step 1. The next sign-in resumes at step 2.
  await page.getByRole('button', { name: /Account menu/ }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/');
  await signIn(page, email.toUpperCase(), password);
  await expect(page.getByRole('group', { name: 'Step 2 of 3' })).toBeVisible();
  for (const skill of ['SQL', 'Python', 'Excel']) {
    await page.getByLabel('Search skills').fill(skill);
    await page.getByRole('checkbox', { name: skill, exact: true }).check();
  }
  await page.getByRole('checkbox', { name: 'Mentoring' }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('group', { name: 'Step 3 of 3' })).toBeVisible();
  await expectGoodPage(page);
  await page.getByRole('checkbox', { name: /Freelancer/ }).check();
  await page.getByRole('button', { name: 'Finish' }).click();

  await expect(page).toHaveURL('/dashboard');
  await expect(page.getByRole('heading', heading('Welcome back, Ana'))).toBeVisible();
  await expectGoodPage(page);
  await page.getByRole('button', { name: /Account menu/ }).click();
  await page.getByRole('menuitem', { name: 'My profile' }).click();
  await expect(page).toHaveURL('/profile');
  const main = page.getByRole('main');
  await expect(main).toContainText('Reno, NV');
  await expect(page.getByRole('list', { name: 'Skills' }).getByRole('listitem')).toHaveCount(3);
  await expect(page.getByRole('list', { name: 'Roles' })).toContainText('Freelancer');
  await expectGoodPage(page);

  await page.getByRole('link', { name: 'Edit profile' }).click();
  await page.getByLabel(/Introduction/).fill('First line\nSecond line');
  await expectGoodPage(page);
  await page.getByRole('link', { name: 'Cancel' }).click();
  const dialog = page.getByRole('dialog', { name: 'Leave without saving?' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByLabel(/Introduction/)).toHaveValue('First line\nSecond line');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Your profile is saved')).toBeVisible();
  await page.reload();
  await expect(main).toContainText('Second line');

  await page.getByRole('button', { name: /Account menu/ }).click();
  await page.getByRole('menuitem', { name: 'Account' }).click();
  await expectGoodPage(page);
  await page.getByRole('main').getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/');
  await page.goBack();
  await expect(page.getByRole('heading', heading('Sign in'))).toBeVisible();
  await expect(main).not.toContainText(email);
});

test('one account holds several roles and switches between workspaces', async ({ page }) => {
  await signIn(page, 'sam.okafor@example.com');
  await expect(page.getByRole('heading', heading('Welcome back, Sam'))).toBeVisible();
  await expectGoodPage(page);
  const switcher = page.getByRole('group', { name: 'Workspace' });
  await expect(switcher.getByRole('button')).toHaveText(['Professional', 'Freelancer', 'Client']);
  await switcher.getByRole('button', { name: 'Client' }).click();
  await expect(switcher.getByRole('button', { name: 'Client' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.reload();
  await expect(switcher.getByRole('button', { name: 'Client' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByText('Working as: Client')).toBeVisible();
  await page.getByRole('link', { name: 'U Freelancing' }).first().click();
  await expect(page).toHaveURL('/freelancing');
  const rail = page.getByRole('complementary', { name: 'U Freelancing navigation' });
  await expect(rail.getByRole('link', { name: 'My Projects' })).toBeVisible();
  await expectGoodPage(page);
  await page.getByRole('button', { name: /Account menu/ }).click();
  await page.getByRole('menuitem', { name: 'My profile' }).click();
  await expect(page.getByRole('heading', heading('Sam Okafor'))).toBeVisible();
  await expect(page.getByText('Demo account, invented person')).toBeVisible();
  await expectGoodPage(page);
});

test('a role is added after confirmation', async ({ page }) => {
  await signIn(page, 'priya.nair@example.com');
  await expect(page.getByRole('heading', heading('Welcome back, Priya'))).toBeVisible();
  await page.getByRole('button', { name: /Account menu/ }).click();
  await page.getByRole('menuitem', { name: 'Account' }).click();
  await expect(page.getByRole('group', { name: 'Workspace' })).toBeHidden();
  await page.getByRole('button', { name: 'Add Client' }).click();
  await page.getByRole('button', { name: 'Confirm Client' }).click();
  await expect(page.getByRole('group', { name: 'Workspace' })).toBeVisible();
});

test('another person sees the profile but no private details', async ({ page }) => {
  await signIn(page, 'karen.whitfield@example.com');
  await expect(page.getByRole('heading', heading('Welcome back, Karen'))).toBeVisible();
  await page.goto('/people/00000000-0000-4000-8000-000000000001');
  await expect(page.getByRole('heading', heading('Maya Torres'))).toBeVisible();
  await expect(page.getByRole('main')).not.toContainText('@example.com');
  await expect(page.getByRole('link', { name: 'Edit profile' })).toHaveCount(0);
  await expectGoodPage(page);
  await page.goto('/people/00000000-0000-4000-8000-00000000ffff');
  await expect(page.getByRole('heading', heading('This profile is not available'))).toBeVisible();
});

test('two open tabs cannot silently overwrite each other', async ({ context, page }) => {
  await signIn(page, 'daniel.brooks@example.com');
  await page.getByRole('link', { name: 'Edit profile' }).first().click();
  const other = await context.newPage();
  await other.goto('/profile/edit');
  await other.getByLabel(/City/).fill('Dayton');
  await expect(page.getByLabel(/City/)).toHaveValue('Columbus');
  await other.getByRole('button', { name: 'Save changes' }).click();
  await expect(other.getByText('Your profile is saved')).toBeVisible();
  await page.getByLabel(/City/).fill('Toledo');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Your profile was changed somewhere else')).toBeVisible();
  await expect(page.getByLabel(/City/)).toHaveValue('Toledo');
  await page.getByRole('button', { name: 'Load the latest version' }).click();
  await expect(page.getByLabel(/City/)).toHaveValue('Dayton');
});

test('an ended session leads back to sign-in and then to the same page', async ({
  context,
  page,
}) => {
  await signIn(page, 'maya.torres@example.com');
  await expect(page.getByRole('heading', heading('Welcome back, Maya'))).toBeVisible();
  await page.getByRole('button', { name: /Account menu/ }).click();
  await page.getByRole('menuitem', { name: 'Account' }).click();
  await expect(page.getByRole('heading', heading('Account'))).toBeVisible();
  await context.clearCookies(); // as if the time had run out
  await page.getByRole('button', { name: 'Add Client' }).click();
  await page.getByRole('button', { name: 'Confirm Client' }).click();
  await expect(page.getByText('Your session has ended')).toBeVisible();
  await expectGoodPage(page);
  await page.getByLabel('Email').fill('maya.torres@example.com');
  await page.getByLabel('Password', { exact: true }).fill(DEMO_PASSWORD);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/account');
});

test('page code cannot read the session, and storage holds no secrets', async ({
  context,
  page,
}) => {
  await signIn(page, 'maya.torres@example.com');
  await expect(page.getByRole('heading', heading('Welcome back, Maya'))).toBeVisible();
  const visible = await page.evaluate(() => ({
    cookies: document.cookie,
    stored: Object.keys(localStorage).length,
    session: JSON.stringify(sessionStorage),
  }));
  expect(visible.cookies).toBe('');
  expect(visible.stored).toBe(0);
  expect(visible.session).not.toMatch(/token|csrf|password|@/i);
  for (const cookie of await context.cookies()) {
    expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax', path: '/' });
  }
});

test('sign-in works with the keyboard alone and gives one general error', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByLabel('Email').focus();
  await page.keyboard.type('sam.okafor@example.com');
  await page.keyboard.press('Tab');
  await page.keyboard.type('not the right one');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toContainText('The email or password is not correct.');
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('');
});
