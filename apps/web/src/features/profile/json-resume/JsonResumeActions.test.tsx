import type { Profile, ProfileImportResult } from '@resume-builder/core';
import { anExperience, aPersonalInfo, aProfile, aProfileEntry } from '@resume-builder/core/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MockRoutes } from '../../../test/mock-api.ts';
import { renderRoute } from '../../../test/render-route.tsx';
import { logIn } from '../../../test/session.ts';

const profile: Profile = aProfile({ personal: aPersonalInfo({ headline: '' }) });
const resumeFile = {
  basics: { name: 'Ada Lovelace', label: 'Engineer' },
  work: [{ name: 'Initech', position: 'Staff Engineer' }],
  awards: [{ title: 'Prize' }],
};

function openProfile(routes: MockRoutes = {}) {
  const fetchMock = logIn({ 'GET /profile': { status: 200, body: profile }, ...routes });
  renderRoute('/profile');
  return fetchMock;
}

const dialog = () => within(screen.getByRole('dialog', { name: 'Import JSON Resume' }));

async function chooseFile(contents: string) {
  await userEvent.click(await screen.findByRole('button', { name: 'Import JSON Resume' }));
  const file = new File([contents], 'resume.json', { type: 'application/json' });
  await userEvent.upload(dialog().getByLabelText('JSON Resume file'), file);
}

describe('JSON Resume on the profile page', () => {
  it('previews a file, then imports it', async () => {
    const posted: unknown[] = [];
    const imported = aProfileEntry('EXPERIENCE', {
      data: anExperience({ company: 'Initech', position: 'Staff Engineer' }),
    });
    openProfile({
      'POST /profile/json-resume': (body) => {
        posted.push(body);
        const result: ProfileImportResult = {
          profile: { ...profile, entries: [imported] },
          skipped: ['awards'],
        };
        return { status: 201, body: result };
      },
    });

    await chooseFile(JSON.stringify(resumeFile));

    const summary = await dialog().findByRole('status');
    expect(summary).toHaveTextContent('Experience: 1 entry');
    expect(summary).toHaveTextContent('Personal details filled in: Headline');
    expect(summary).toHaveTextContent('awards');
    await userEvent.click(dialog().getByRole('button', { name: 'Import' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(posted).toEqual([resumeFile]);
    expect(await screen.findByText('Staff Engineer')).toBeInTheDocument();
  });

  it('lists the problems of an invalid file and sends nothing', async () => {
    const fetchMock = openProfile();

    await chooseFile(JSON.stringify({ work: [{ name: 'Acme', startDate: 'last spring' }] }));

    expect(await dialog().findByRole('alert')).toHaveTextContent('work[0].startDate');
    expect(dialog().getByRole('button', { name: 'Import' })).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining('/profile/json-resume'),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('says when the file is not JSON', async () => {
    openProfile();

    await chooseFile('not json');

    expect(await dialog().findByRole('alert')).toHaveTextContent("isn't valid JSON");
  });

  it('keeps the dialog open when the server rejects the import', async () => {
    openProfile({ 'POST /profile/json-resume': { status: 500 } });
    await chooseFile(JSON.stringify(resumeFile));

    await userEvent.click(await dialog().findByRole('button', { name: 'Import' }));

    expect(await dialog().findByRole('alert')).toHaveTextContent("Couldn't import the file");
  });

  describe('export', () => {
    const downloads: { fileName: string }[] = [];

    beforeEach(() => {
      downloads.length = 0;
      URL.createObjectURL = vi.fn(() => 'blob:resume');
      URL.revokeObjectURL = vi.fn();
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        downloads.push({ fileName: this.download });
      });
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('downloads the profile as a JSON Resume file named after the user', async () => {
      openProfile({
        'GET /profile/json-resume': { status: 200, body: { basics: { name: 'Ada Lovelace' } } },
      });

      await userEvent.click(await screen.findByRole('button', { name: 'Export JSON Resume' }));

      await waitFor(() => {
        expect(downloads).toEqual([{ fileName: 'Ada Lovelace resume.json' }]);
      });
    });
  });
});
