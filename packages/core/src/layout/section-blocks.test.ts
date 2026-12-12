import { describe, expect, it } from 'vitest';

import { yearMonthSchema } from '../model/dates.ts';
import {
  aDocumentEntry,
  anEducation,
  anEntrySection,
  anExperience,
  aPersonalInfo,
  aProject,
  aSkillGroup,
  aSummarySection,
  textsOf,
} from '../testing/index.ts';
import { buildContactBlock, buildNameBlock, buildSectionBlock } from './section-blocks.ts';

const ym = (value: string) => yearMonthSchema.parse(value);

describe('buildSectionBlock', () => {
  it('builds a summary as its title over a rule, then its text, linked to the section', () => {
    const summary = aSummarySection({ title: 'Summary', text: 'Builds reliable systems.' });

    const block = buildSectionBlock(summary);

    expect(block).toMatchObject({ type: 'column', sectionId: summary.id });
    const [title, body] = block.children;
    expect(title?.type === 'column' && title.children.map((child) => child.type)).toEqual([
      'heading',
      'divider',
    ]);
    expect(body?.type).toBe('text');
    expect(textsOf(block)).toEqual(['Summary', 'Builds reliable systems.']);
  });

  it('builds an experience with title and dates on one row, company, and highlights', () => {
    const entry = aDocumentEntry('experience', {
      data: anExperience({
        position: 'Backend Intern',
        company: 'Acme',
        location: 'Istanbul',
        period: { start: ym('2024-06'), end: 'present' },
        highlights: ['Cut latency by 40%'],
      }),
    });

    const block = buildSectionBlock(
      anEntrySection('experience', { title: 'Experience', entries: [entry] }),
    );
    const [, entryBlock] = block.children;

    expect(entryBlock).toMatchObject({ type: 'column', keepTogether: true });
    expect(entryBlock && textsOf(entryBlock)).toEqual([
      'Backend Intern',
      'Jun 2024 – Present',
      'Acme · Istanbul',
      'Cut latency by 40%',
    ]);
  });

  it('leaves out empty fields instead of printing blank lines', () => {
    const entry = aDocumentEntry('education', {
      data: anEducation({
        institution: 'Sabancı University',
        degree: '',
        field: '',
        gpa: '',
        highlights: [],
      }),
    });

    const block = buildSectionBlock(anEntrySection('education', { entries: [entry] }));

    expect(textsOf(block).slice(1)).toEqual(['Sabancı University']);
  });

  it('builds projects and skills with their own fields', () => {
    const project = aDocumentEntry('projects', {
      data: aProject({
        name: 'CV Builder',
        role: '',
        url: 'https://cv.dev',
        description: 'A tool.',
        highlights: [],
        technologies: ['TypeScript', 'React'],
      }),
    });
    const skills = aDocumentEntry('skills', {
      data: aSkillGroup({ name: 'Languages', skills: ['Go', 'SQL'] }),
    });

    expect(
      textsOf(
        buildSectionBlock(anEntrySection('projects', { title: 'Projects', entries: [project] })),
      ),
    ).toEqual(['Projects', 'CV Builder', 'https://cv.dev', 'A tool.', 'TypeScript, React']);
    expect(
      textsOf(buildSectionBlock(anEntrySection('skills', { title: 'Skills', entries: [skills] }))),
    ).toEqual(['Skills', 'Languages', 'Go, SQL']);
  });
});

describe('personal blocks', () => {
  const personal = aPersonalInfo({
    fullName: 'Ada Lovelace',
    headline: 'Engineer',
    email: 'ada@example.com',
    phone: '',
    location: 'London',
    links: [{ label: 'GitHub', url: 'https://github.com/ada' }],
  });

  it('builds the name and headline', () => {
    expect(textsOf(buildNameBlock(personal))).toEqual(['Ada Lovelace', 'Engineer']);
  });

  it('builds contact details as a line or a list, skipping empty ones', () => {
    expect(buildContactBlock(personal, 'row')).toMatchObject({ type: 'row' });
    expect(buildContactBlock(personal, 'column')).toMatchObject({ type: 'column' });
    expect(textsOf(buildContactBlock(personal, 'row'))).toEqual([
      'ada@example.com',
      'London',
      'GitHub',
    ]);
  });
});
