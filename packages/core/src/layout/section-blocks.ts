import { formatDateRange, type DateRange } from '../model/dates.ts';
import type { EntryOfKind, EntrySectionKind, Section } from '../model/document-content.ts';
import type { PersonalInfo } from '../model/personal.ts';
import { column, divider, heading, link, list, row, text } from '../rendering/nodes.ts';
import type { ColumnNode, RenderNode } from '../rendering/render-tree.ts';

/*
 * How each part of a CV becomes render nodes, shared by every layout:
 * a layout decides where blocks go, these functions decide what a block is.
 */

const joined = (...parts: string[]) => parts.filter((part) => part.trim() !== '').join(' · ');

/** An entry's title on the left and its dates on the right. */
function titleRow(title: string, period: DateRange): RenderNode {
  return row([heading(3, title), text(formatDateRange(period), { tone: 'muted' })], {
    justify: 'between',
  });
}

type EntryData<K extends EntrySectionKind> = EntryOfKind<K>['data'];

/** The nodes of one entry, per section kind. */
const ENTRY_BLOCKS: { [K in EntrySectionKind]: (data: EntryData<K>) => (RenderNode | null)[] } = {
  experience: (data) => [
    titleRow(data.position, data.period),
    text(joined(data.company, data.location), { tone: 'accent' }),
    list(data.highlights),
  ],
  education: (data) => [
    titleRow(data.institution, data.period),
    text(joined(data.degree, data.field), { tone: 'accent' }),
    text(data.gpa === '' ? '' : `GPA ${data.gpa}`, { tone: 'muted' }),
    list(data.highlights),
  ],
  projects: (data) => [
    titleRow(data.name, data.period),
    text(data.role, { tone: 'accent' }),
    link(data.url, data.url),
    text(data.description),
    list(data.highlights),
    text(data.technologies.join(', '), { tone: 'muted', italic: true }),
  ],
  skills: (data) => [text(data.name, { bold: true }), text(data.skills.join(', '))],
};

/** One section: its title over a rule, then its text or entries, each kept on one page. */
export function buildSectionBlock(section: Section): ColumnNode {
  const title = column([heading(2, section.title), divider()], { gap: 'xs' });
  return column([title, ...sectionBody(section)], { gap: 'md', sectionId: section.id });
}

function sectionBody(section: Section): RenderNode[] {
  if (section.kind === 'summary') {
    return [text(section.text)].filter((node) => node !== null);
  }
  const blocks = ENTRY_BLOCKS[section.kind] as (data: unknown) => (RenderNode | null)[];
  return section.entries.map((entry) =>
    column(blocks(entry.data), { gap: 'xs', keepTogether: true }),
  );
}

/** The name and headline at the top of the page. */
export function buildNameBlock(personal: PersonalInfo): ColumnNode {
  return column([heading(1, personal.fullName), text(personal.headline, { tone: 'accent' })], {
    gap: 'xs',
  });
}

/** Email, phone, location and links, as one line (`row`) or one per line (`column`). */
export function buildContactBlock(personal: PersonalInfo, direction: 'row' | 'column'): RenderNode {
  const items = [
    text(personal.email, { tone: 'muted' }),
    text(personal.phone, { tone: 'muted' }),
    text(personal.location, { tone: 'muted' }),
    ...personal.links.map(({ label, url }) => link(label, url)),
  ];
  return direction === 'row' ? row(items, { gap: 'md' }) : column(items, { gap: 'xs' });
}
