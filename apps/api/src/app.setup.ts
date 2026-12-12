import type { INestApplication } from '@nestjs/common';

export const GLOBAL_PREFIX = 'api';

/** App-wide HTTP setup, shared by main.ts and the integration tests. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(GLOBAL_PREFIX);
}
