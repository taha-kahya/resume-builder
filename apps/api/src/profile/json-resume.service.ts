import { isDeepStrictEqual } from 'node:util';

import { Injectable } from '@nestjs/common';
import {
  fillPersonalInfo,
  parseJsonResume,
  personalInfoSchema,
  toJsonResume,
  type JsonResume,
  type ProfileImportResult,
} from '@resume-builder/core';

import { ValidationError } from '../common/validation.error.ts';
import { ProfileRepository } from './profile.repository.ts';

/** Moves a profile in and out as JSON Resume (docs/architecture/data-model.md#json-resume-mapping). */
@Injectable()
export class JsonResumeService {
  constructor(private readonly profiles: ProfileRepository) {}

  async export(userId: string): Promise<JsonResume> {
    return toJsonResume(await this.profiles.findByUserId(userId));
  }

  /**
   * Appends the file's entries and fills in empty personal details. An invalid
   * file is rejected with every problem and changes nothing.
   */
  async import(userId: string, file: unknown): Promise<ProfileImportResult> {
    const parsed = parseJsonResume(file);
    if (!parsed.success) {
      throw new ValidationError(parsed.problems);
    }
    const current = await this.profiles.findByUserId(userId);
    const filled = personalInfoSchema.safeParse(
      fillPersonalInfo(current.personal, parsed.data.personal),
    );
    if (!filled.success) {
      // Each value was valid; only the merge can fail, by adding too many links.
      throw ValidationError.fromZod(filled.error);
    }
    await this.profiles.importProfile(userId, {
      personal: isDeepStrictEqual(filled.data, current.personal) ? null : filled.data,
      entries: parsed.data.entries,
    });
    return {
      profile: await this.profiles.findByUserId(userId),
      skipped: parsed.data.skipped,
    };
  }
}
