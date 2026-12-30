import { expect, test } from '@playwright/test';
import { expectGoodPage, signIn } from './helpers';

test('user walks all 8 U Connect sections, posts a U Help question, and checks accessibility', async ({
  page,
}) => {
  await signIn(page, 'maya.torres@example.com');
  await page
    .getByRole('navigation', { name: 'Modules' })
    .getByRole('link', { name: 'U Connect' })
    .click();
  await expect(page).toHaveURL('/connect');
  await expect(page.getByRole('heading', { level: 1, name: 'Home Feed' })).toBeVisible();
  await expectGoodPage(page);

  // Create a U Help post
  await page.getByRole('tab', { name: 'U Help' }).first().click();
  await page.getByLabel('Post content').fill('How do you test focus order in dialogs?');
  await page.getByRole('button', { name: 'Ask U Help' }).click();
  await expect(page.getByText('How do you test focus order in dialogs?')).toBeVisible();

  const nav = page.getByRole('complementary', { name: 'U Connect navigation' });
  const sections: [string, string][] = [
    ['My Network', 'My Network'],
    ['Challenges', 'Challenges'],
    ['Collaboration', 'Collaboration'],
    ['U Circles', 'U Circles'],
    ['Opportunities', 'Opportunities'],
    ['My Profile', 'My Profile'],
    ['Saved', 'Saved'],
  ];

  for (const [linkName, headingName] of sections) {
    await nav.getByRole('link', { name: linkName }).click();
    await expect(page.getByRole('heading', { level: 1, name: headingName })).toBeVisible();
    await expectGoodPage(page);
  }
});
