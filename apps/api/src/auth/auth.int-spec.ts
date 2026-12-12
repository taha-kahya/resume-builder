import type { Server } from 'node:http';

import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { createTestApp } from '../../test/create-test-app.ts';
import { uniqueEmail } from '../../test/unique.ts';
import type { ValidationErrorBody } from '../common/zod-validation.pipe.ts';

describe('auth endpoints (integration)', () => {
  let app: INestApplication<Server>;
  const password = 'correct horse battery';

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const post = (path: string, body: object) =>
    request(app.getHttpServer()).post(`/api/auth/${path}`).send(body);

  it('registers, then logs in', async () => {
    const email = uniqueEmail();

    const registered = await post('register', { email, password });
    expect(registered.status).toBe(201);
    expect(registered.body).toEqual({ accessToken: expect.any(String) });

    const loggedIn = await post('login', { email, password });
    expect(loggedIn.status).toBe(200);
    expect(loggedIn.body).toEqual({ accessToken: expect.any(String) });
  });

  it('rejects invalid input, listing every problem', async () => {
    const response = await post('register', { email: 'not-an-email', password: 'short' });

    expect(response.status).toBe(400);
    expect((response.body as ValidationErrorBody).issues).toEqual([
      { path: 'email', message: 'must be a valid email address' },
      { path: 'password', message: 'must be at least 8 characters' },
    ]);
  });

  it('rejects a registered email with 409', async () => {
    const email = uniqueEmail();
    await post('register', { email, password });

    const response = await post('register', { email, password });

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ error: 'EmailTaken' });
  });

  it('rejects a wrong password with 401', async () => {
    const email = uniqueEmail();
    await post('register', { email, password });

    const response = await post('login', { email, password: 'wrong password' });

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: 'InvalidCredentials' });
  });
});
