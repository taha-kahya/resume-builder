import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { AppModule } from '../src/app.module.ts';
import { configureApp } from '../src/app.setup.ts';

/** The whole API, wired as in production, against the test database. */
export async function createTestApp(): Promise<INestApplication<Server>> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<INestApplication<Server>>();
  app.useLogger(false);
  configureApp(app);
  await app.init();
  return app;
}
