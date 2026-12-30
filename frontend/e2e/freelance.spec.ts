import { expect, test } from '@playwright/test';
import { expectGoodPage, signIn } from './helpers';

test('U Freelancing marketplace, workspace, and differentiators pass accessibility and 320px checks', async ({
  page,
}) => {
  await signIn(page, 'maya.torres@example.com');
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back, Maya' })).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Modules' })
    .getByRole('link', { name: 'U Freelancing' })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Marketplace' })).toBeVisible();
  await expect(page.getByText('Find the Right Talent. Get Your Work Done.')).toBeVisible();
  await expectGoodPage(page);

  const rail = page.getByRole('complementary', { name: 'U Freelancing navigation' });

  await rail.getByRole('link', { name: 'Find Freelancers' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Find Freelancers' })).toBeVisible();
  await expectGoodPage(page);

  await rail.getByRole('link', { name: 'Explore Services' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Explore Services' })).toBeVisible();
  await expectGoodPage(page);

  await rail.getByRole('link', { name: 'Find Projects' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Find Projects' })).toBeVisible();
  await expectGoodPage(page);

  await rail.getByRole('link', { name: 'Dashboard' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Freelancing Dashboard' }),
  ).toBeVisible();
  await expectGoodPage(page);

  await rail.getByRole('link', { name: 'Requests & Quotes' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Requests & U Quotes' })).toBeVisible();
  await expectGoodPage(page);

  await rail.getByRole('link', { name: 'Engagements' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Engagements' })).toBeVisible();
  await expect(page.getByText(/Simulated payment notice/i)).toBeVisible();
  await expectGoodPage(page);

  await rail.getByRole('link', { name: 'Saved' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Saved' })).toBeVisible();
  await expectGoodPage(page);
});
