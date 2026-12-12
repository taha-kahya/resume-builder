import type { Server } from 'node:http';

import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { Profile, ProfileEntry } from '@resume-builder/core';
import { anExperience } from '@resume-builder/core/testing';
import request from 'supertest';

import { createTestApp } from '../../test/create-test-app.ts';
import { registerUser, type TestUser } from '../../test/register-user.ts';

/**
 * User B must not be able to read or change anything of user A's, and must not
 * even learn that A's entries exist: they look exactly like missing ones (404).
 */
describe('profile ownership (integration)', () => {
  let app: INestApplication<Server>;
  let owner: TestUser;
  let intruder: TestUser;
  let entry: ProfileEntry;

  beforeAll(async () => {
    app = await createTestApp();
    owner = await registerUser(app);
    intruder = await registerUser(app);
    const response = await api()
      .post('/api/profile/entries')
      .set('Authorization', owner.authorization)
      .send({ kind: 'EXPERIENCE', data: anExperience() })
      .expect(201);
    entry = response.body as ProfileEntry;
  });

  afterAll(async () => {
    await app.close();
  });

  const api = () => request(app.getHttpServer());
  const profileOf = async (user: TestUser) =>
    (await api().get('/api/profile').set('Authorization', user.authorization).expect(200))
      .body as Profile;

  it("doesn't show another user's entries", async () => {
    expect((await profileOf(intruder)).entries).toEqual([]);
  });

  it("can't update another user's entry", async () => {
    const response = await api()
      .patch(`/api/profile/entries/${entry.id}`)
      .set('Authorization', intruder.authorization)
      .send({ data: { company: 'Hijacked' } });

    expect(response.status).toBe(404);
  });

  it("can't delete another user's entry", async () => {
    await api()
      .delete(`/api/profile/entries/${entry.id}`)
      .set('Authorization', intruder.authorization)
      .expect(404);
  });

  it("can't reorder another user's entries", async () => {
    await api()
      .put('/api/profile/entries/order')
      .set('Authorization', intruder.authorization)
      .send({ kind: 'EXPERIENCE', ids: [entry.id] })
      .expect(400);
  });

  it("leaves the owner's profile untouched after all of the above", async () => {
    expect((await profileOf(owner)).entries).toEqual([entry]);
  });
});
