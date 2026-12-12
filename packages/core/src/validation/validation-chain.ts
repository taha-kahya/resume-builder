import type { DocumentContent } from '../model/document-content.ts';
import { DateConsistencyHandler } from './date-consistency-handler.ts';
import { EmptySectionHandler } from './empty-section-handler.ts';
import type { Finding } from './finding.ts';
import { PlaceholderHandler } from './placeholder-handler.ts';
import { RequiredFieldsHandler } from './required-fields-handler.ts';
import { SchemaHandler } from './schema-handler.ts';
import type { ValidationHandler } from './validation-handler.ts';

/**
 * Assembles the validation chain. The order is part of the design: structure
 * first, then content, then cosmetic warnings; only this function knows it.
 */
export function buildValidationChain(): ValidationHandler {
  const head = new SchemaHandler();
  head
    .setNext(new RequiredFieldsHandler())
    .setNext(new PlaceholderHandler())
    .setNext(new DateConsistencyHandler())
    .setNext(new EmptySectionHandler());
  return head;
}

/** Every problem in a document, in chain order. Used by the editor, export and the API. */
export function validateDocument(content: DocumentContent, now: Date): readonly Finding[] {
  return buildValidationChain().handle({ content, now });
}
