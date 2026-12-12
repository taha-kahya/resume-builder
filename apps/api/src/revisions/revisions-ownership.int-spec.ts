import type { Server } from 'node:http';

import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { DocumentDetails, RevisionSummary } from '@resume-builder/core';
import request from 'supertest';

import { createTestApp } from '../../test/create-test-app.ts';
import { registerUser, type TestUser } from '../../test/register-user.ts';

/** User B must not be able to see, add to or delete user A's revisions. */
describe('revision ownership (integration)', () => {
  let app: INestApplication<Server>;
  let owner: TestUser;
  let intruder: TestUser;
  let document: DocumentDetails;
  let revision: RevisionSummary;

  beforeAll(async () => {
    app = await createTestApp();
    owner = await registerUser(app);
    intruder = await registerUser(app);
    document = (
      await as(owner, api().post('/api/documents')).send({ title: "Owner's CV" }).expect(201)
    ).body as DocumentDetails;
    revision = (
      await as(owner, api().post(revisions()))
        .send({ kind: 'MANUAL', label: 'Private', snapshot: document.content })
        .expect(201)
    ).body as RevisionSummary;
  });

  afterAll(async () => {
    await app.close();
  });

  const api = () => request(app.getHttpServer());
  const as = <T extends request.Test>(user: TestUser, test: T) =>
    test.set('Authorization', user.authorization);
  const revisions = () => `/api/documents/${document.id}/revisions`;

  it("can't list or read another user's revisions", async () => {
    await as(intruder, api().get(revisions())).expect(404);
    await as(intruder, api().get(`${revisions()}/${revision.id}`)).expect(404);
  });

  it("can't save a revision to another user's document", async () => {
    await as(intruder, api().post(revisions()))
      .send({ kind: 'MANUAL', snapshot: document.content })
      .expect(404);
  });

  it("can't delete another user's revision", async () => {
    await as(intruder, api().delete(`${revisions()}/${revision.id}`)).expect(404);

    const list = (await as(owner, api().get(revisions())).expect(200)).body as RevisionSummary[];
    expect(list).toEqual([revision]);
  });
});
