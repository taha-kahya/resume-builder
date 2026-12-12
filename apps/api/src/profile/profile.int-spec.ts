import type { Server } from 'node:http';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { PersonalDetails, Profile, ProfileEntry } from '@resume-builder/core';
import { anExperience, aPersonalInfo, aSkillGroup } from '@resume-builder/core/testing';
import request from 'supertest';

import { createTestApp } from '../../test/create-test-app.ts';
import { registerUser, type TestUser } from '../../test/register-user.ts';

describe('profile endpoints (integration)', () => {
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
  const getProfile = async () =>
    (await api().get('/api/profile').set('Authorization', user.authorization).expect(200))
      .body as Profile;
  const addEntry = async (body: object) =>
    (
      await api()
        .post('/api/profile/entries')
        .set('Authorization', user.authorization)
        .send(body)
        .expect(201)
    ).body as ProfileEntry;

  it('starts with an empty profile', async () => {
    const profile = await getProfile();

    expect(profile.personal.fullName).toBe('');
    expect(profile.personalVersion).toBe(1);
    expect(profile.entries).toEqual([]);
  });

  it('replaces the personal details', async () => {
    const response = await api()
      .put('/api/profile/personal')
      .set('Authorization', user.authorization)
      .send(aPersonalInfo())
      .expect(200);

    expect(response.body as PersonalDetails).toEqual({
      personal: aPersonalInfo(),
      personalVersion: 2,
    });
    expect((await getProfile()).personal).toEqual(aPersonalInfo());
  });

  it('appends entries per kind and returns them ordered', async () => {
    const first = await addEntry({ kind: 'EXPERIENCE', data: anExperience({ company: 'A' }) });
    const skills = await addEntry({ kind: 'SKILL_GROUP', data: aSkillGroup() });
    const second = await addEntry({ kind: 'EXPERIENCE', data: anExperience({ company: 'B' }) });

    expect([first.position, skills.position, second.position]).toEqual([0, 0, 1]);
    expect((await getProfile()).entries.map((entry) => entry.id)).toEqual([
      first.id,
      second.id,
      skills.id,
    ]);
  });

  it('rejects an entry whose data does not match its kind', async () => {
    await api()
      .post('/api/profile/entries')
      .set('Authorization', user.authorization)
      .send({ kind: 'PROJECT', data: aSkillGroup() })
      .expect(400);
  });

  it('updates an entry and increments its version', async () => {
    const entry = await addEntry({ kind: 'EXPERIENCE', data: anExperience() });

    const response = await api()
      .patch(`/api/profile/entries/${entry.id}`)
      .set('Authorization', user.authorization)
      .send({ data: { position: 'Staff Engineer' } })
      .expect(200);

    expect(response.body).toMatchObject({ version: 2, data: { position: 'Staff Engineer' } });
  });

  it('deletes an entry and closes the gap in positions', async () => {
    const first = await addEntry({ kind: 'EXPERIENCE', data: anExperience() });
    const second = await addEntry({ kind: 'EXPERIENCE', data: anExperience() });

    await api()
      .delete(`/api/profile/entries/${first.id}`)
      .set('Authorization', user.authorization)
      .expect(204);

    expect((await getProfile()).entries).toEqual([{ ...second, position: 0 }]);
  });

  it('reorders the entries of one kind', async () => {
    const first = await addEntry({ kind: 'EXPERIENCE', data: anExperience() });
    const second = await addEntry({ kind: 'EXPERIENCE', data: anExperience() });

    await api()
      .put('/api/profile/entries/order')
      .set('Authorization', user.authorization)
      .send({ kind: 'EXPERIENCE', ids: [second.id, first.id] })
      .expect(200);

    expect((await getProfile()).entries.map((entry) => entry.id)).toEqual([second.id, first.id]);
  });

  it('requires a token', async () => {
    await api().get('/api/profile').expect(401);
  });
});
