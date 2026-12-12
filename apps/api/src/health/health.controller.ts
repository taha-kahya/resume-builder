import { Controller, Get } from '@nestjs/common';

import { Public } from '../auth/public.decorator.ts';

export interface HealthStatus {
  status: 'ok';
}

/** Liveness check, used by local tooling and by hosting platforms. */
@Public()
@Controller('health')
export class HealthController {
  @Get()
  check(): HealthStatus {
    return { status: 'ok' };
  }
}
