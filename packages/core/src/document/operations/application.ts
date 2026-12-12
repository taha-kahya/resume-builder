import {
  applicationContextSchema,
  type ApplicationContext,
  type DocumentContent,
} from '../../model/document-content.ts';
import { InvalidEditError } from '../errors.ts';

/** Replaces the application context, or throws InvalidEditError if it is invalid. */
export function setApplicationContext(
  content: DocumentContent,
  application: ApplicationContext,
): DocumentContent {
  const parsed = applicationContextSchema.safeParse(application);
  if (!parsed.success) {
    throw InvalidEditError.fromZod(parsed.error);
  }
  return { ...content, application: parsed.data };
}
