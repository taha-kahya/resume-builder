import type { Server } from 'node:http';

import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { DocumentDetails, DocumentSummary, ProfileEntry } from '@resume-builder/core';
import { anExperience } from '@resume-builder/core/testing';
import request from 'supertest';

import { createTestApp } from '../../test/create-test-app.ts';
import { registerUser, type TestUser } from '../../test/register-user.ts';

/**
 * User B must not be able to read, change or delete user A's documents, nor copy
 * A's profile entries into their own; A's data looks exactly like missing data.
 */
describe('document ownership (integration)', () => {
  let app: INestApplication<Server>;
  let owner: TestUser;
  let intruder: TestUser;
  let document: DocumentDetails;
  let ownersEntry: ProfileEntry;

  beforeAll(async () => {
    app = await createTestApp();
    owner = await registerUser(app);
    intruder = await registerUser(app);
    ownersEntry = (
      await as(owner, api().post('/api/profile/entries'))
        .send({ kind: 'EXPERIENCE', data: anExperience() })
        .expect(201)
    ).body as ProfileEntry;
    document = (
      await as(owner, api().post('/api/documents')).send({ title: "Owner's CV" }).expect(201)
    ).body as DocumentDetails;
  });

  afterAll(async () => {
    await app.close();
  });

  const api = () => request(app.getHttpServer());
  const as = <T extends request.Test>(user: TestUser, test: T) =>
    test.set('Authorization', user.authorization);

  it("doesn't list another user's documents", async () => {
    const list = (await as(intruder, api().get('/api/documents')).expect(200))
      .body as DocumentSummary[];

    expect(list).toEqual([]);
  });

  it("can't read another user's document", async () => {
    await as(intruder, api().get(`/api/documents/${document.id}`)).expect(404);
  });

  it("can't save over another user's document, even with the right version", async () => {
    await as(intruder, api().put(`/api/documents/${document.id}`))
      .send({ title: 'Mine now', content: document.content, version: document.version })
      .expect(404);

    const unchanged = (await as(owner, api().get(`/api/documents/${document.id}`)).expect(200))
      .body as DocumentDetails;
    expect(unchanged).toMatchObject({ title: "Owner's CV", version: 1 });
  });

  it("can't duplicate another user's document", async () => {
    await as(intruder, api().post(`/api/documents/${document.id}/duplicate`)).expect(404);

    const list = (await as(intruder, api().get('/api/documents')).expect(200))
      .body as DocumentSummary[];
    expect(list).toEqual([]);
  });

  it("can't validate another user's document", async () => {
    await as(intruder, api().get(`/api/documents/${document.id}/validation`)).expect(404);
  });

  it("can't delete another user's document", async () => {
    await as(intruder, api().delete(`/api/documents/${document.id}`)).expect(404);
    await as(owner, api().get(`/api/documents/${document.id}`)).expect(200);
  });

  it("can't copy another user's profile entries into a document", async () => {
    const response = await as(intruder, api().post('/api/documents'))
      .send({ title: 'Stolen', profileEntryIds: [ownersEntry.id] })
      .expect(400);

    expect(response.body).toMatchObject({
      issues: [expect.objectContaining({ path: 'profileEntryIds' })],
    });
  });
});
