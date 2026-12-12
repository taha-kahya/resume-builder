import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import type { AccessTokenResponse } from '@resume-builder/core';
import request from 'supertest';

import { uniqueEmail } from './unique.ts';

export interface TestUser {
  email: string;
  /** Ready to use: `.set('Authorization', user.authorization)`. */
  authorization: string;
}

/** Registers a fresh user through the API and returns their credentials. */
export async function registerUser(app: INestApplication<Server>): Promise<TestUser> {
  const email = uniqueEmail();
  const response = await request(app.getHttpServer())
    .post('/api/auth/register')
    .send({ email, password: 'correct horse battery' })
    .expect(201);
  const { accessToken } = response.body as AccessTokenResponse;
  return { email, authorization: `Bearer ${accessToken}` };
}
