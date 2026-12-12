import { aDocumentContent, anEntrySection, aSummarySection } from '@resume-builder/core/testing';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { aDocumentDetails } from '../../../test/documents.ts';
import { renderRoute } from '../../../test/render-route.tsx';
import { logIn } from '../../../test/session.ts';

const content = aDocumentContent({
  sections: [
    aSummarySection({ title: 'Summary' }),
    anEntrySection('experience', { title: 'Experience' }),
    anEntrySection('skills', { title: 'Skills' }),
  ],
});

const railTitles = () =>
  within(screen.getByRole('navigation', { name: 'Sections' }))
    .getAllByRole('button', { name: /^Reorder / })
    .map((handle) => handle.getAttribute('aria-label')?.replace('Reorder ', ''));

describe('section reordering', () => {
  beforeEach(() => {
    // jsdom has no layout; stack the rows 32px apart so keyboard moves can find neighbours.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const row = this.closest('li');
      const index = row ? [...(row.parentElement?.children ?? [])].indexOf(row) : 0;
      return DOMRect.fromRect({ x: 0, y: index * 32, width: 200, height: 32 });
    });
  });

  it('moves a section with the keyboard, and the move can be undone', async () => {
    logIn({ 'GET /documents/doc-1': { status: 200, body: aDocumentDetails({ content }) } });
    renderRoute('/documents/doc-1');
    const handle = await screen.findByRole('button', { name: 'Reorder Summary' });

    handle.focus();
    await userEvent.keyboard(' ');
    await userEvent.keyboard('{ArrowDown}');
    await act(async () => {
      await userEvent.keyboard(' ');
    });

    expect(railTitles()).toEqual(['Experience', 'Summary', 'Skills']);

    await userEvent.click(screen.getByRole('button', { name: /^Undo Move section/ }));
    expect(railTitles()).toEqual(['Summary', 'Experience', 'Skills']);
  });
});
