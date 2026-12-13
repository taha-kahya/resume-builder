import { z } from 'zod';

/*
 * Building blocks for user-entered text. Fields may be empty while the user is
 * editing: missing required values are reported by validation, not rejected here.
 * Lengths are bounded so a single field can't bloat a stored document.
 */

export const MAX_SHORT_TEXT = 200;
export const MAX_LONG_TEXT = 2000;
export const MAX_LIST_ITEMS = 30;

/** A single line: a name, a title, a company. */
export const shortTextSchema = z.string().max(MAX_SHORT_TEXT);

/** A paragraph: a summary or a description. */
export const longTextSchema = z.string().max(MAX_LONG_TEXT);

/** Bullet points, such as an experience's highlights. */
export const textListSchema = z.array(z.string().max(MAX_LONG_TEXT)).max(MAX_LIST_ITEMS);

/** Short labels, such as skills or technologies. */
export const tagListSchema = z.array(shortTextSchema).max(MAX_LIST_ITEMS);

/** Either empty or a valid email address. */
const EMAIL_PROBLEM = 'must be a valid email address';
export const optionalEmailSchema = z.union([z.literal(''), z.email(EMAIL_PROBLEM)], {
  error: EMAIL_PROBLEM,
});

/** Either empty or a valid http(s) URL. */
const URL_PROBLEM = 'must be a full web address, like https://example.com';
export const optionalUrlSchema = z.union(
  [z.literal(''), z.url({ protocol: /^https?$/, error: URL_PROBLEM })],
  { error: URL_PROBLEM },
);

/** Shortens a text to at most `max` characters, ending in "…" if it was cut. */
export function truncateText(text: string, max: number = MAX_SHORT_TEXT): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}
