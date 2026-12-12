import { describe, expect, it } from 'vitest';

import { column, divider, heading, link, list, row, text } from './nodes.ts';

describe('render node constructors', () => {
  it('build nodes with defaults', () => {
    expect(text('Hello')).toEqual({ type: 'text', text: 'Hello', tone: 'body' });
    expect(text('Lead', { tone: 'accent', bold: true })).toEqual({
      type: 'text',
      text: 'Lead',
      tone: 'accent',
      bold: true,
    });
    expect(heading(2, 'Experience')).toEqual({ type: 'heading', level: 2, text: 'Experience' });
    expect(divider()).toEqual({ type: 'divider' });
  });

  it('produce nothing for empty values', () => {
    expect(text('  ')).toBeNull();
    expect(heading(1, '')).toBeNull();
    expect(list(['', ' '])).toBeNull();
    expect(link('Site', '')).toBeNull();
  });

  it('drop empty children from containers', () => {
    const node = column([
      text('a'),
      text(''),
      false,
      row([text('b'), null], { justify: 'between' }),
    ]);

    expect(node).toEqual({
      type: 'column',
      gap: 'sm',
      children: [
        { type: 'text', text: 'a', tone: 'body' },
        {
          type: 'row',
          gap: 'sm',
          justify: 'between',
          children: [{ type: 'text', text: 'b', tone: 'body' }],
        },
      ],
    });
  });

  it('keep only non-empty list items, and fall back to the URL as link text', () => {
    expect(list(['One', '', 'Two'])).toEqual({ type: 'list', items: ['One', 'Two'] });
    expect(link('', 'https://ada.dev')).toEqual({
      type: 'link',
      text: 'https://ada.dev',
      href: 'https://ada.dev',
    });
  });
});
