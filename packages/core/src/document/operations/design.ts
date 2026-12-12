import {
  layoutIdSchema,
  themeSchema,
  type DocumentContent,
  type LayoutId,
  type Theme,
} from '../../model/document-content.ts';
import { InvalidEditError } from '../errors.ts';

/** Switches the layout, or throws InvalidEditError for an unknown layout. */
export function setLayout(content: DocumentContent, layoutId: LayoutId): DocumentContent {
  const parsed = layoutIdSchema.safeParse(layoutId);
  if (!parsed.success) {
    throw InvalidEditError.fromZod(parsed.error);
  }
  return { ...content, layout: { id: parsed.data } };
}

/** Replaces the theme, or throws InvalidEditError if it is invalid. */
export function setTheme(content: DocumentContent, theme: Theme): DocumentContent {
  const parsed = themeSchema.safeParse(theme);
  if (!parsed.success) {
    throw InvalidEditError.fromZod(parsed.error);
  }
  return { ...content, theme: parsed.data };
}
