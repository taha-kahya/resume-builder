import type { Server } from 'node:http';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type {
  DocumentDetails,
  DocumentSummary,
  ProfileEntry,
  ValidationReport,
} from '@resume-builder/core';
import { anExperience } from '@resume-builder/core/testing';
import request from 'supertest';

import { createTestApp } from '../../test/create-test-app.ts';
import { registerUser, type TestUser } from '../../test/register-user.ts';

describe('document endpoints (integration)', () => {
  let app: INestApplication<Server>;
  let user: TestUser;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    user = await registerUser(app);
  });

  afterAll(async () => {
    await app.close();
  });

  const api = () => request(app.getHttpServer());
  const as = <T extends request.Test>(test: T) => test.set('Authorization', user.authorization);
  const createDocument = async (body: object) =>
    (await as(api().post('/api/documents')).send(body).expect(201)).body as DocumentDetails;

  it('creates a document from selected profile entries', async () => {
    const entry = (
      await as(api().post('/api/profile/entries'))
        .send({ kind: 'EXPERIENCE', data: anExperience({ position: 'Intern' }) })
        .expect(201)
    ).body as ProfileEntry;

    const document = await createDocument({
      title: 'Backend CV',
      layout: 'two-column',
      profileEntryIds: [entry.id],
      application: { company: 'Spotify', role: 'Backend Intern', notes: '' },
    });

    expect(document).toMatchObject({ title: 'Backend CV', version: 1 });
    expect(document.content.layout.id).toBe('two-column');
    const experience = document.content.sections.find((section) => section.kind === 'experience');
    expect(experience).toMatchObject({
      entries: [{ data: { position: 'Intern' }, source: { profileEntryId: entry.id, version: 1 } }],
    });
  });

  it('creates an empty document with defaults when only a title is given', async () => {
    const document = await createDocument({ title: 'Blank' });

    expect(document.content.layout.id).toBe('single-column');
    expect(document.content.application).toEqual({ company: '', role: '', notes: '' });
  });

  it('lists, reads, saves and deletes documents', async () => {
    const document = await createDocument({
      title: 'CV',
      application: { company: 'Acme', role: 'Intern', notes: 'long job post' },
    });

    const list = (await as(api().get('/api/documents')).expect(200)).body as DocumentSummary[];
    expect(list).toEqual([
      {
        id: document.id,
        title: 'CV',
        application: { company: 'Acme', role: 'Intern' },
        layout: 'single-column',
        updatedAt: document.updatedAt,
      },
    ]);

    const saved = (
      await as(api().put(`/api/documents/${document.id}`))
        .send({ title: 'Renamed', content: document.content, version: 1 })
        .expect(200)
    ).body as DocumentDetails;
    expect(saved).toMatchObject({ title: 'Renamed', version: 2 });
    expect((await as(api().get(`/api/documents/${document.id}`)).expect(200)).body).toEqual(saved);

    await as(api().delete(`/api/documents/${document.id}`)).expect(204);
    await as(api().get(`/api/documents/${document.id}`)).expect(404);
  });

  it('rejects invalid content', async () => {
    const document = await createDocument({ title: 'CV' });

    const response = await as(api().put(`/api/documents/${document.id}`))
      .send({
        title: '',
        content: { ...document.content, layout: { id: 'three-column' } },
        version: 1,
      })
      .expect(400);

    expect(response.body).toMatchObject({
      error: 'Validation',
      issues: expect.arrayContaining([expect.objectContaining({ path: 'title' })]),
    });
  });

  it('rejects a save based on an outdated version with 409', async () => {
    const document = await createDocument({ title: 'CV' });
    const save = { title: 'CV', content: document.content, version: 1 };
    await as(api().put(`/api/documents/${document.id}`))
      .send(save)
      .expect(200);

    const response = await as(api().put(`/api/documents/${document.id}`))
      .send(save)
      .expect(409);

    expect(response.body).toMatchObject({ error: 'StaleWrite' });
  });

  it('accepts exactly one of two simultaneous saves of the same version', async () => {
    const document = await createDocument({ title: 'CV' });
    const saveAs = (title: string) =>
      as(api().put(`/api/documents/${document.id}`)).send({
        title,
        content: document.content,
        version: 1,
      });

    const responses = await Promise.all([saveAs('Tab A'), saveAs('Tab B')]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    const stored = (await as(api().get(`/api/documents/${document.id}`)).expect(200))
      .body as DocumentDetails;
    const winner = responses.find((response) => response.status === 200)?.body as DocumentDetails;
    expect(stored).toMatchObject({ title: winner.title, version: 2 });
  });

  it('validates a stored document with the chain from core', async () => {
    const document = await createDocument({
      title: 'CV',
      application: { company: '', role: '', notes: '' },
    });

    const report = (await as(api().get(`/api/documents/${document.id}/validation`)).expect(200))
      .body as ValidationReport;

    // A new user has no name yet, and a new document has empty sections.
    expect(report.findings).toContainEqual(
      expect.objectContaining({
        code: 'missing-field',
        path: { scope: 'personal', field: 'fullName' },
      }),
    );
    expect(report.findings).toContainEqual(expect.objectContaining({ code: 'empty-section' }));
  });

  it('duplicates a document without its revisions', async () => {
    const document = await createDocument({
      title: 'Backend CV',
      application: { company: 'Spotify', role: 'Backend Intern', notes: '' },
    });
    await as(api().post(`/api/documents/${document.id}/revisions`))
      .send({ kind: 'MANUAL', label: 'Sent', snapshot: document.content })
      .expect(201);

    const copy = (await as(api().post(`/api/documents/${document.id}/duplicate`)).expect(201))
      .body as DocumentDetails;

    expect(copy).toMatchObject({ title: 'Copy of Backend CV', version: 1 });
    expect(copy.content.application).toEqual(document.content.application);
    expect((await as(api().get(`/api/documents/${copy.id}`)).expect(200)).body).toEqual(copy);
    expect((await as(api().get(`/api/documents/${copy.id}/revisions`)).expect(200)).body).toEqual(
      [],
    );
  });
});
