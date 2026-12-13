import { expectNoAxeViolations } from '../support/axe.ts';
import { EditorPage } from '../support/editor-page.ts';
import { expect, test } from '../support/fixtures.ts';
import { seedCv } from '../support/seed.ts';

test.describe('automated accessibility checks', () => {
  test('logged-out pages', async ({ page }) => {
    await page.goto('/login');
    // With the form's error messages showing.
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
    await expectNoAxeViolations(page);

    await page.goto('/register');
    await expectNoAxeViolations(page);
  });

  test('dashboard, profile and the new-CV wizard', async ({ page, account }) => {
    await seedCv(account.api);
    await page.goto('/documents');
    await expect(page.getByRole('heading', { name: 'Backend CV' })).toBeVisible();
    await expectNoAxeViolations(page);

    await page.goto('/profile');
    const experience = page.getByRole('region', { name: 'Experience' });
    await experience.getByRole('button', { name: 'Add experience' }).click();
    await expectNoAxeViolations(page);

    await page.getByRole('button', { name: 'Import JSON Resume' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectNoAxeViolations(page);
    await page.keyboard.press('Escape');

    await page.goto('/documents/new');
    await page.getByLabel('Title').fill('Frontend CV');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('heading', { name: 'Choose entries' })).toBeFocused();
    await expectNoAxeViolations(page);
  });

  test('the editor and its panels', async ({ page, account }) => {
    const { documentId } = await seedCv(account.api);
    const editor = new EditorPage(page);
    await editor.open(documentId);
    await expectNoAxeViolations(page);

    for (const panel of ['Application', 'Experience', 'Design', 'History']) {
      await editor.showPanel(panel);
      await expectNoAxeViolations(page);
    }
  });

  test('the skip link moves focus to the main content', async ({ page, account }) => {
    await page.goto('/documents');
    await expect(page.getByText(account.email)).toBeVisible();
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skipLink).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
  });
});
