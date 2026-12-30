import { expect, test } from '@playwright/test';
import { expectGoodPage, signIn } from './helpers';

test('signed-in user navigates all five module shells and checks notifications', async ({
  page,
}) => {
  await signIn(page, 'maya.torres@example.com');
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back, Maya' })).toBeVisible();
  await expectGoodPage(page);

  await page.getByRole('button', { name: 'Notifications' }).click();
  await expect(page.getByRole('region', { name: 'Sample notifications' })).toBeVisible();
  await expect(page.getByText('No updates yet.')).toBeVisible();
  await page.keyboard.press('Escape');

  const nav = page.getByRole('navigation', { name: 'Modules' });
  await nav.getByRole('link', { name: 'U Connect' }).click();
  await expect(page).toHaveURL('/connect');
  await expect(page.getByRole('heading', { level: 1, name: 'Home Feed' })).toBeVisible();
  await expectGoodPage(page);

  await nav.getByRole('link', { name: 'U Freelancing' }).click();
  await expect(page).toHaveURL('/freelancing');
  await expect(page.getByRole('heading', { level: 1, name: 'Marketplace' })).toBeVisible();
  await expectGoodPage(page);

  await nav.getByRole('link', { name: 'U Learn' }).click();
  await expect(page).toHaveURL('/learn');
  await expect(page.getByRole('heading', { level: 1, name: 'Browse' })).toBeVisible();
  await expectGoodPage(page);

  await nav.getByRole('link', { name: 'Jobs' }).click();
  await expect(page).toHaveURL('/jobs');
  await expect(page.getByRole('heading', { level: 1, name: 'Find jobs' })).toBeVisible();
  await expectGoodPage(page);

  await nav.getByRole('link', { name: 'U Chat' }).click();
  await expect(page).toHaveURL('/chat');
  await expect(page.getByRole('heading', { level: 1, name: 'U Chat' })).toBeVisible();
  await expectGoodPage(page);
});
