import { Body, Controller, Get, Post } from '@nestjs/common';
import type { JsonResume, ProfileImportResult } from '@resume-builder/core';

import type { AuthenticatedUser } from '../auth/authenticated-user.ts';
import { CurrentUser } from '../auth/current-user.decorator.ts';
import { JsonResumeService } from './json-resume.service.ts';

@Controller('profile/json-resume')
export class JsonResumeController {
  constructor(private readonly jsonResume: JsonResumeService) {}

  @Get()
  export(@CurrentUser() user: AuthenticatedUser): Promise<JsonResume> {
    return this.jsonResume.export(user.id);
  }

  /** The body is the file itself; the service validates it, with paths into the file. */
  @Post()
  import(
    @CurrentUser() user: AuthenticatedUser,
    @Body() file: unknown,
  ): Promise<ProfileImportResult> {
    return this.jsonResume.import(user.id, file);
  }
}
