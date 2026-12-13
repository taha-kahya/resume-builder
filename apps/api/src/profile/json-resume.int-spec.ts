import type { Server } from 'node:http';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { JsonResume, Profile, ProfileImportResult } from '@resume-builder/core';
import { anExperience, aPersonalInfo } from '@resume-builder/core/testing';
import request from 'supertest';

import { createTestApp } from '../../test/create-test-app.ts';
import { registerUser, type TestUser } from '../../test/register-user.ts';

const PATH = '/api/profile/json-resume';

describe('JSON Resume endpoints (integration)', () => {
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
  const importFile = (file: unknown) =>
    api()
      .post(PATH)
      .set('Authorization', user.authorization)
      .send(file as object);
  const getProfile = async () =>
    (await api().get('/api/profile').set('Authorization', user.authorization).expect(200))
      .body as Profile;

  it('imports a file into the profile, appending entries in one step', async () => {
    await api()
      .post('/api/profile/entries')
      .set('Authorization', user.authorization)
      .send({ kind: 'EXPERIENCE', data: anExperience() })
      .expect(201);

    const response = await importFile({
      basics: { name: 'Ada Lovelace', email: 'ada@example.com' },
      work: [{ name: 'Initech', position: 'Engineer', startDate: '2022-01' }],
      education: [{ institution: 'Sabancı University', studyType: 'BSc' }],
      awards: [{ title: 'Prize' }],
    }).expect(201);

    const { profile, skipped } = response.body as ProfileImportResult;
    expect(skipped).toEqual(['awards']);
    expect(profile.personal).toMatchObject({ fullName: 'Ada Lovelace', email: 'ada@example.com' });
    expect(profile.personalVersion).toBe(2);
    expect(profile.entries.map(({ kind, position, version }) => [kind, position, version])).toEqual(
      [
        ['EDUCATION', 0, 1],
        ['EXPERIENCE', 0, 1],
        ['EXPERIENCE', 1, 1],
      ],
    );
    expect(await getProfile()).toEqual(profile);
  });

  it('rejects an invalid file with the problems and their paths, importing nothing', async () => {
    const response = await importFile({
      basics: { email: 'not an email' },
      work: [{ name: 'Acme' }, { name: 'Initech', endDate: 'soon' }],
    }).expect(400);

    expect(response.body).toMatchObject({
      error: 'Validation',
      issues: [
        { path: 'basics.email', message: expect.any(String) as unknown },
        { path: 'work[1].endDate', message: expect.any(String) as unknown },
      ],
    });
    expect((await getProfile()).entries).toEqual([]);
  });

  it('exports the profile, which imports back into an empty profile unchanged', async () => {
    await api()
      .put('/api/profile/personal')
      .set('Authorization', user.authorization)
      .send(aPersonalInfo())
      .expect(200);
    await api()
      .post('/api/profile/entries')
      .set('Authorization', user.authorization)
      .send({ kind: 'EXPERIENCE', data: anExperience() })
      .expect(201);
    const exported = (await api().get(PATH).set('Authorization', user.authorization).expect(200))
      .body as JsonResume;
    const original = await getProfile();

    user = await registerUser(app);
    const { profile } = (await importFile(exported).expect(201)).body as ProfileImportResult;

    expect(profile.personal).toEqual(original.personal);
    expect(profile.entries.map(({ kind, data }) => ({ kind, data }))).toEqual(
      original.entries.map(({ kind, data }) => ({ kind, data })),
    );
  });

  it('requires a logged-in user', async () => {
    await api().get(PATH).expect(401);
    await api().post(PATH).send({}).expect(401);
  });
});
