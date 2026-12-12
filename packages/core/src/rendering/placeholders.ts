import type { ApplicationContext, DocumentContent, Section } from '../model/document-content.ts';

/*
 * {{company}} and {{role}} placeholders (docs/architecture/data-model.md#placeholders).
 * Stored raw; replaced only for rendering, so the same text works for any application.
 */

export const PLACEHOLDER_KEYS = ['company', 'role'] as const;
export type PlaceholderKey = (typeof PLACEHOLDER_KEYS)[number];

/** `{{ key }}`, whitespace allowed inside the braces. */
const PLACEHOLDER = /\{\{\s*([\w-]+)\s*\}\}/g;

export interface PlaceholderMatch {
  /** As written, e.g. "{{ company }}". */
  raw: string;
  key: string;
}

/** Every placeholder in a text, known or not. */
export function findPlaceholders(text: string): PlaceholderMatch[] {
  return [...text.matchAll(PLACEHOLDER)].map(([raw, key = '']) => ({ raw, key }));
}

export function isPlaceholderKey(key: string): key is PlaceholderKey {
  return (PLACEHOLDER_KEYS as readonly string[]).includes(key);
}

/**
 * Content whose placeholders were replaced: what layouts receive. The brand stops
 * raw content from reaching a layout by mistake.
 */
export type ResolvedContent = DocumentContent & { readonly __resolved: true };

/**
 * Replaces placeholders with the application's values in every text of the CV.
 * Unknown keys and keys without a value stay as written, so the problem is visible
 * (validation reports them) instead of leaving a silent gap.
 */
export function resolvePlaceholders(content: DocumentContent): ResolvedContent {
  const replace = replacer(content.application);
  const resolved: DocumentContent = {
    ...content,
    personal: { ...content.personal, data: mapStrings(content.personal.data, replace) },
    sections: content.sections.map((section) => resolveSection(section, replace)),
  };
  return resolved as ResolvedContent;
}

function replacer(application: ApplicationContext): (text: string) => string {
  return (text) =>
    text.replace(PLACEHOLDER, (raw, key: string) => {
      const value = isPlaceholderKey(key) ? application[key].trim() : '';
      return value === '' ? raw : value;
    });
}

function resolveSection(section: Section, replace: (text: string) => string): Section {
  const title = replace(section.title);
  if (section.kind === 'summary') {
    return { ...section, title, text: replace(section.text) };
  }
  const entries = section.entries.map((entry) => ({
    ...entry,
    data: mapStrings(entry.data, replace),
  }));
  return { ...section, title, entries } as Section;
}

/** Applies `replace` to every string in a plain JSON value, keeping its shape. */
function mapStrings<T>(value: T, replace: (text: string) => string): T {
  if (typeof value === 'string') {
    return replace(value) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item: unknown) => mapStrings(item, replace)) as T;
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, mapStrings(item, replace)]),
    ) as T;
  }
  return value;
}
