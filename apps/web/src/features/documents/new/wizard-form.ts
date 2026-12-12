import {
  applicationContextSchema,
  documentTitleSchema,
  layoutIdSchema,
} from '@resume-builder/core';
import { z } from 'zod';

/** What the wizard collects; becomes the POST /documents body. */
export const wizardSchema = z.object({
  title: documentTitleSchema,
  layout: layoutIdSchema,
  profileEntryIds: z.array(z.string()),
  application: applicationContextSchema,
});
export type WizardValues = z.infer<typeof wizardSchema>;
