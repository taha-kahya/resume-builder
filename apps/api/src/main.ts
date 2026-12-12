import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.ts';
import { configureApp } from './app.setup.ts';
import { AppConfig } from './config/app-config.ts';

async function bootstrap(): Promise<void> {
  // Fails here, before listening, if the environment is invalid.
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  app.enableShutdownHooks();
  await app.listen(app.get(AppConfig).port);
}

await bootstrap();
