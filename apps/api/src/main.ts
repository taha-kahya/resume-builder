import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.ts';
import { AppConfig } from './config/app-config.ts';

const GLOBAL_PREFIX = 'api';

async function bootstrap(): Promise<void> {
  // Fails here, before listening, if the environment is invalid.
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix(GLOBAL_PREFIX);
  app.enableShutdownHooks();
  await app.listen(app.get(AppConfig).port);
}

await bootstrap();
