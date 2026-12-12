import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import {
  newProfileEntrySchema,
  personalInfoSchema,
  profileEntryOrderSchema,
  type NewProfileEntry,
  type PersonalDetails,
  type PersonalInfo,
  type Profile,
  type ProfileEntry,
  type ProfileEntryOrder,
  type ProfileEntryPatch,
} from '@resume-builder/core';
import { z } from 'zod';

import type { AuthenticatedUser } from '../auth/authenticated-user.ts';
import { CurrentUser } from '../auth/current-user.decorator.ts';
import { ZodValidationPipe } from '../common/zod-validation.pipe.ts';
import { ProfileService } from './profile.service.ts';

/** The fields themselves are validated by the service, which knows the entry's kind. */
const entryPatchSchema = z.object({ data: z.record(z.string(), z.unknown()) });

@Controller('profile')
export class ProfileController {
  constructor(private readonly profile: ProfileService) {}

  @Get()
  get(@CurrentUser() user: AuthenticatedUser): Promise<Profile> {
    return this.profile.get(user.id);
  }

  @Put('personal')
  updatePersonal(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(personalInfoSchema)) personal: PersonalInfo,
  ): Promise<PersonalDetails> {
    return this.profile.updatePersonal(user.id, personal);
  }

  @Post('entries')
  addEntry(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(newProfileEntrySchema)) entry: NewProfileEntry,
  ): Promise<ProfileEntry> {
    return this.profile.addEntry(user.id, entry);
  }

  @Put('entries/order')
  reorderEntries(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(profileEntryOrderSchema)) order: ProfileEntryOrder,
  ): Promise<ProfileEntry[]> {
    return this.profile.reorderEntries(user.id, order);
  }

  @Patch('entries/:id')
  updateEntry(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) entryId: string,
    @Body(new ZodValidationPipe(entryPatchSchema)) patch: ProfileEntryPatch,
  ): Promise<ProfileEntry> {
    return this.profile.updateEntry(user.id, entryId, patch.data);
  }

  @Delete('entries/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeEntry(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) entryId: string,
  ): Promise<void> {
    return this.profile.removeEntry(user.id, entryId);
  }
}
