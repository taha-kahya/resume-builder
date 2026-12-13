import { EditorPage } from '../support/editor-page.ts';
import { expect, test } from '../support/fixtures.ts';

test('a new user fills in the profile and creates a CV from it', async ({ page, account }) => {
  await page.goto('/profile');
  await expect(page.getByText(account.email)).toBeVisible();

  const personal = page.locator('form').filter({ has: page.getByLabel('Full name') });
  await personal.getByLabel('Full name').fill('Ayşe Yılmaz');
  await personal.getByLabel('Email').fill('ayse@example.com');
  await personal.getByRole('button', { name: 'Save' }).click();
  await expect(personal.getByRole('status')).toHaveText('Saved');

  const experience = page.getByRole('region', { name: 'Experience' });
  await experience.getByRole('button', { name: 'Add experience' }).click();
  await experience.getByLabel('Position').fill('Software Engineering Intern');
  await experience.getByLabel('Company').fill('Trendyol');
  await experience.getByLabel('Dates start').fill('2025-06');
  await experience.getByLabel('Dates end').fill('2025-09');
  await experience.getByLabel('Highlights').fill('Cut checkout latency by 40%');
  await experience.getByRole('button', { name: 'Add experience' }).click();
  await expect(experience.getByText('Software Engineering Intern')).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Documents' })
    .click();
  await page.getByRole('link', { name: 'New CV' }).click();
  await page.getByLabel('Title').fill('Backend CV');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('checkbox', { name: /Software Engineering Intern/ })).toBeChecked();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByLabel('Target company').fill('Spotify');
  await page.getByLabel('Target role').fill('Backend Intern');
  await page.getByRole('button', { name: 'Create CV' }).click();

  const editor = new EditorPage(page);
  await editor.expectPreview();
  await expect(page.getByRole('heading', { level: 1, name: 'Backend CV' })).toBeVisible();
  await expect(editor.field('Full name')).toHaveValue('Ayşe Yılmaz');

  await page.getByRole('link', { name: 'Back to your CVs' }).click();
  await expect(page.getByRole('heading', { name: 'Backend CV' })).toBeVisible();
});
