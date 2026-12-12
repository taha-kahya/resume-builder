import type { ApplicationContext } from '../model/document-content.ts';
import {
  findPlaceholders,
  isPlaceholderKey,
  PLACEHOLDER_KEYS,
  type PlaceholderKey,
} from '../rendering/placeholders.ts';
import type { Finding } from './finding.ts';
import { printedFields, type PrintedField } from './printed-content.ts';
import { ValidationHandler, type ValidationContext } from './validation-handler.ts';

/** How each placeholder's value is called in the application settings. */
const PLACEHOLDER_SOURCES: Readonly<Record<PlaceholderKey, string>> = {
  company: 'target company',
  role: 'target role',
};

/**
 * Reports placeholders that would be printed as written: unknown keys such as
 * {{salary}}, and known keys whose application value is empty.
 */
export class PlaceholderHandler extends ValidationHandler {
  protected check({ content }: ValidationContext): readonly Finding[] {
    return printedFields(content).flatMap((field) => findingsIn(field, content.application));
  }
}

const KNOWN_PLACEHOLDERS = PLACEHOLDER_KEYS.map((key) => `{{${key}}}`).join(' or ');

/** One finding per problematic placeholder in a field, even if it appears twice. */
function findingsIn(field: PrintedField, application: ApplicationContext): Finding[] {
  const keys = new Set(field.texts.flatMap(findPlaceholders).map((match) => match.key));
  return [...keys].flatMap((key) => {
    const problem = problemWith(key, application);
    return problem === null
      ? []
      : [
          {
            ...problem,
            severity: 'error',
            message: `${field.where}: ${problem.message}`,
            path: field.path,
          },
        ];
  });
}

function problemWith(
  key: string,
  application: ApplicationContext,
): Pick<Finding, 'code' | 'message'> | null {
  if (!isPlaceholderKey(key)) {
    return {
      code: 'unknown-placeholder',
      message: `{{${key}}} is not a known placeholder. Use ${KNOWN_PLACEHOLDERS}.`,
    };
  }
  return application[key].trim() === ''
    ? {
        code: 'unresolved-placeholder',
        message: `{{${key}}} has no value. Set the ${PLACEHOLDER_SOURCES[key]}.`,
      }
    : null;
}
