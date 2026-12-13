import { readFile } from 'node:fs/promises';

import { expect, test } from '../support/fixtures.ts';

const RESUME = {
  basics: {
    name: 'Ayşe Yılmaz',
    email: 'ayse@example.com',
    profiles: [{ network: 'GitHub', url: 'https://github.com/ayse' }],
  },
  work: [
    {
      name: 'Trendyol',
      position: 'Software Engineering Intern',
      startDate: '2025-06-01',
      endDate: '2025-09-30',
      highlights: ['Cut checkout latency by 40%'],
    },
  ],
  skills: [{ name: 'Languages', keywords: ['TypeScript', 'Go'] }],
  languages: [{ language: 'Turkish', fluency: 'Native' }],
};

test('a JSON Resume file is previewed, imported and exported again', async ({ page, account }) => {
  await page.goto('/profile');
  await expect(page.getByText(account.email)).toBeVisible();
  await page.getByRole('button', { name: 'Import JSON Resume' }).click();

  const dialog = page.getByRole('dialog');
  await dialog.locator('input[type="file"]').setInputFiles({
    name: 'resume.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(RESUME)),
  });
  await expect(dialog.getByText('languages', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByLabel('Full name')).toHaveValue('Ayşe Yılmaz');
  const experience = page.getByRole('region', { name: 'Experience' });
  await expect(experience.getByText('Software Engineering Intern')).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON Resume' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('Ayşe Yılmaz resume.json');
  const exported = JSON.parse(await readFile(await file.path(), 'utf8')) as typeof RESUME;
  expect(exported.basics.name).toBe('Ayşe Yılmaz');
  expect(exported.work[0]?.position).toBe('Software Engineering Intern');
});
