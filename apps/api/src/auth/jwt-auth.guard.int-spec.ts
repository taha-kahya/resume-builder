import type { Server } from 'node:http';

import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';

import { createTestApp } from '../../test/create-test-app.ts';
import { registerUser } from '../../test/register-user.ts';

describe('global JWT guard (integration)', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const me = (authorization?: string) => {
    const call = request(app.getHttpServer()).get('/api/auth/me');
    return authorization === undefined ? call : call.set('Authorization', authorization);
  };

  it('lets a logged-in user see who they are', async () => {
    const user = await registerUser(app);

    const response = await me(user.authorization);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: expect.any(String), email: user.email });
  });

  it.each([
    ['no token', undefined],
    ['a malformed header', 'Token abc'],
    ['a forged token', 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.c2lnbmF0dXJl'],
  ])('rejects a request with %s', async (_, authorization) => {
    const response = await me(authorization);

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: 'Unauthenticated' });
  });

  it('rejects an expired token', async () => {
    const jwt = app.get(JwtService, { strict: false });
    const expired = await jwt.signAsync({ sub: 'someone' }, { expiresIn: -1 });

    expect((await me(`Bearer ${expired}`)).status).toBe(401);
  });

  it('keeps public routes open', async () => {
    await request(app.getHttpServer()).get('/api/health').expect(200);
  });
});
