import type { ApiClient } from './api-client.ts';

/** The profile most tests start from: personal details and one entry of each kind. */
export const SAMPLE_PERSONAL = {
  fullName: 'Ayşe Yılmaz',
  headline: '{{role}} at {{company}}',
  email: 'ayse@example.com',
  phone: '+90 555 000 00 00',
  location: 'İstanbul',
  links: [{ label: 'GitHub', url: 'https://github.com/ayse' }],
};

export const SAMPLE_EXPERIENCE = {
  kind: 'EXPERIENCE',
  data: {
    company: 'Trendyol',
    position: 'Software Engineering Intern',
    location: 'İstanbul',
    period: { start: '2025-06', end: '2025-09' },
    highlights: ['Built a Go service that cut checkout latency by 40%'],
  },
} as const;

const SAMPLE_ENTRIES = [
  SAMPLE_EXPERIENCE,
  {
    kind: 'EDUCATION',
    data: {
      institution: 'Sabancı University',
      degree: 'BSc',
      field: 'Computer Science',
      period: { start: '2022-09', end: '2026-06' },
      gpa: '',
      highlights: [],
    },
  },
  { kind: 'SKILL_GROUP', data: { name: 'Languages', skills: ['TypeScript', 'Go', 'SQL'] } },
] as const;

export interface SeededCv {
  documentId: string;
  /** Profile entry ids, in the order of the sample entries (experience first). */
  entryIds: string[];
  title: string;
}

/** Fills the profile with the sample data and creates a CV from all of it. */
export async function seedCv(api: ApiClient, title = 'Backend CV'): Promise<SeededCv> {
  await api.send('PUT', '/profile/personal', SAMPLE_PERSONAL);
  const entryIds: string[] = [];
  for (const entry of SAMPLE_ENTRIES) {
    entryIds.push((await api.send<{ id: string }>('POST', '/profile/entries', entry)).id);
  }
  const document = await api.send<{ id: string }>('POST', '/documents', {
    title,
    layout: 'single-column',
    application: { company: 'Spotify', role: 'Backend Intern', notes: '' },
    profileEntryIds: entryIds,
  });
  return { documentId: document.id, entryIds, title };
}
