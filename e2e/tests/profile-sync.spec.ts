import { EditorPage } from '../support/editor-page.ts';
import { expect, test } from '../support/fixtures.ts';
import { SAMPLE_EXPERIENCE, SAMPLE_PERSONAL, seedCv } from '../support/seed.ts';

test('profile changes reach a CV only after the user reviews them', async ({ page, account }) => {
  const { documentId, entryIds } = await seedCv(account.api);
  const editor = new EditorPage(page);
  await editor.open(documentId);
  await editor.fill('Phone', '+90 555 111 11 11');
  await editor.expectSaved();

  // Edited on the profile page, e.g. in another tab.
  await account.api.send('PUT', '/profile/personal', {
    ...SAMPLE_PERSONAL,
    email: 'ayse.yilmaz@example.com',
    phone: '+90 555 999 99 99',
  });
  await account.api.send('PATCH', `/profile/entries/${String(entryIds[0])}`, {
    data: { ...SAMPLE_EXPERIENCE.data, position: 'Backend Engineering Intern' },
  });
  await editor.open(documentId);

  await editor.button('Review updates').click();
  const dialog = page.getByRole('dialog', { name: 'Updates from your profile' });
  // The phone was edited in this CV, so its update starts unselected.
  await expect(
    dialog.getByRole('checkbox', { name: 'Apply Email from your profile' }),
  ).toBeChecked();
  await expect(
    dialog.getByRole('checkbox', { name: 'Apply Phone from your profile' }),
  ).not.toBeChecked();
  await dialog.getByRole('button', { name: /^Apply \d+ changes?$/ }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByText('Your profile has changed')).toBeHidden();
  await expect(editor.field('Email')).toHaveValue('ayse.yilmaz@example.com');
  await expect(editor.field('Phone')).toHaveValue('+90 555 111 11 11');

  await editor.button(/^Undo Apply profile updates/).click();
  await expect(editor.field('Email')).toHaveValue(SAMPLE_PERSONAL.email);
});
