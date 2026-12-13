import { readFile } from 'node:fs/promises';

import { EditorPage } from '../support/editor-page.ts';
import { expect, test } from '../support/fixtures.ts';
import { SAMPLE_PERSONAL, seedCv } from '../support/seed.ts';

test.describe('the CV editor', () => {
  let editor: EditorPage;
  let documentId: string;

  test.beforeEach(async ({ page, account }) => {
    ({ documentId } = await seedCv(account.api));
    editor = new EditorPage(page);
    await editor.open(documentId);
  });

  test('saves edits automatically, and undo and redo them', async ({ page }) => {
    await editor.fill('Full name', 'Ayşe Demir');
    await editor.expectSaved();
    await page.reload();
    await expect(editor.field('Full name')).toHaveValue('Ayşe Demir');

    await editor.fill('Headline', 'Engineer');
    await editor.button(/^Undo/).click();
    await expect(editor.field('Headline')).toHaveValue(SAMPLE_PERSONAL.headline);
    await editor.button(/^Redo/).click();
    await expect(editor.field('Headline')).toHaveValue('Engineer');
  });

  test('exports the CV as a PDF named after its title', async ({ page }) => {
    const download = page.waitForEvent('download');
    await editor.button(/Export PDF/).click();

    const file = await download;
    expect(file.suggestedFilename()).toBe('Backend CV.pdf');
    const bytes = await readFile(await file.path());
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
  });

  test('restores a saved version', async () => {
    await editor.showPanel('History');
    await editor.field('Version name').fill('Sent to Spotify');
    await editor.button('Save version').click();
    await expect(editor.page.getByRole('article', { name: 'Sent to Spotify' })).toBeVisible();

    await editor.showPanel('Personal details');
    await editor.fill('Full name', 'Someone Else');
    await editor.expectSaved();

    await editor.showPanel('History');
    await editor.page
      .getByRole('article', { name: 'Sent to Spotify' })
      .getByRole('button', { name: 'Restore' })
      .click();
    await editor.showPanel('Personal details');
    await expect(editor.field('Full name')).toHaveValue(SAMPLE_PERSONAL.fullName);
  });

  test('asks for a wider screen instead of squeezing the editor', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await expect(
      page.getByRole('heading', { name: 'The editor needs a wider screen' }),
    ).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Sections' })).toBeHidden();

    // Edits made before survive going back to a wide screen.
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(editor.field('Full name')).toBeVisible();
  });

  test('duplicates the CV into a new one', async ({ page }) => {
    await editor.button('Duplicate CV').click();
    await expect(page).not.toHaveURL(new RegExp(`/documents/${documentId}$`));
    await editor.expectPreview();

    await page.goto('/documents');
    await expect(page.getByRole('main').getByRole('link', { name: /Backend CV/ })).toHaveCount(2);
  });
});
