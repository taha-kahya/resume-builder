import type { Server } from 'node:http';

import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { Controller, Get, type INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { DomainError, NotFoundError } from './domain-error.ts';
import { DomainErrorFilter } from './domain-error.filter.ts';

class StaleWriteError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'StaleWrite';
}

@Controller('fail')
class FailingController {
  @Get('not-found')
  notFound(): never {
    throw new NotFoundError('Document');
  }

  @Get('conflict')
  conflict(): never {
    throw new StaleWriteError('The document was modified elsewhere.');
  }

  @Get('unexpected')
  unexpected(): never {
    throw new Error('secret internal detail');
  }
}

describe('DomainErrorFilter', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [FailingController],
      providers: [{ provide: APP_FILTER, useClass: DomainErrorFilter }],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useLogger(false);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('maps a not-found error to 404', async () => {
    const response = await request(app.getHttpServer()).get('/fail/not-found');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      statusCode: 404,
      error: 'NotFound',
      message: 'Document not found.',
    });
  });

  it('maps a conflict error to 409 with its code', async () => {
    const response = await request(app.getHttpServer()).get('/fail/conflict');

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ error: 'StaleWrite' });
  });

  it('leaves other errors to Nest, which hides their details', async () => {
    const response = await request(app.getHttpServer()).get('/fail/unexpected');

    expect(response.status).toBe(500);
    expect(JSON.stringify(response.body)).not.toContain('secret');
  });
});
