import type { Server } from 'node:http';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import {
  MAX_AUTOMATIC_REVISIONS,
  type DocumentDetails,
  type RevisionDetails,
  type RevisionSummary,
} from '@resume-builder/core';
import request from 'supertest';

import { createTestApp } from '../../test/create-test-app.ts';
import { registerUser, type TestUser } from '../../test/register-user.ts';

describe('revision endpoints (integration)', () => {
  let app: INestApplication<Server>;
  let user: TestUser;
  let document: DocumentDetails;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    user = await registerUser(app);
    document = (await as(api().post('/api/documents')).send({ title: 'CV' }).expect(201))
      .body as DocumentDetails;
  });

  afterAll(async () => {
    await app.close();
  });

  const api = () => request(app.getHttpServer());
  const as = <T extends request.Test>(test: T) => test.set('Authorization', user.authorization);
  const revisions = () => `/api/documents/${document.id}/revisions`;
  const save = async (body: object) =>
    (
      await as(api().post(revisions()))
        .send({ snapshot: document.content, ...body })
        .expect(201)
    ).body as RevisionSummary;

  it('saves, lists, returns and deletes a revision', async () => {
    const saved = await save({ kind: 'MANUAL', label: '  Sent to Spotify  ' });
    expect(saved).toMatchObject({ kind: 'MANUAL', label: 'Sent to Spotify' });

    const list = (await as(api().get(revisions())).expect(200)).body as RevisionSummary[];
    expect(list).toEqual([saved]);

    const details = (await as(api().get(`${revisions()}/${saved.id}`)).expect(200))
      .body as RevisionDetails;
    expect(details).toEqual({ ...saved, snapshot: document.content });

    await as(api().delete(`${revisions()}/${saved.id}`)).expect(204);
    await as(api().get(`${revisions()}/${saved.id}`)).expect(404);
  });

  it('rejects a snapshot that is not valid document content', async () => {
    const response = await as(api().post(revisions()))
      .send({ kind: 'MANUAL', snapshot: { ...document.content, layout: { id: 'three-column' } } })
      .expect(400);

    expect(response.body).toMatchObject({ error: 'Validation' });
  });

  it('prunes automatic revisions beyond the limit', async () => {
    for (let index = 0; index <= MAX_AUTOMATIC_REVISIONS; index += 1) {
      await save({ kind: 'AUTO' });
    }

    const list = (await as(api().get(revisions())).expect(200)).body as RevisionSummary[];
    expect(list).toHaveLength(MAX_AUTOMATIC_REVISIONS);
  });

  it('deletes the revisions with their document', async () => {
    await save({ kind: 'MANUAL', label: 'Kept until the document goes' });

    await as(api().delete(`/api/documents/${document.id}`)).expect(204);

    await as(api().get(revisions())).expect(404);
  });
});
