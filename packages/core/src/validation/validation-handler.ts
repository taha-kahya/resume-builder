import type { DocumentContent } from '../model/document-content.ts';
import type { Finding } from './finding.ts';

/** What is validated: the document's content and the current time. */
export interface ValidationContext {
  readonly content: DocumentContent;
  /** Passed in, never read inside a handler, so date checks are deterministic. */
  readonly now: Date;
}

/**
 * One link of the validation chain (the Chain of Responsibility pattern).
 * Each handler adds the findings of its own check, then decides whether the
 * request goes on to the next handler. This is the collecting variant: by
 * default every handler passes the request on, so the user sees every problem.
 * See docs/design-patterns/chain-of-responsibility.md.
 */
export abstract class ValidationHandler {
  private next: ValidationHandler | undefined;

  /** Links `handler` after this one and returns it, so links can be chained. */
  setNext(handler: ValidationHandler): ValidationHandler {
    this.next = handler;
    return handler;
  }

  handle(context: ValidationContext, findings: readonly Finding[] = []): readonly Finding[] {
    const collected = [...findings, ...this.check(context)];
    return this.next !== undefined && this.shouldContinue(collected)
      ? this.next.handle(context, collected)
      : collected;
  }

  /** This handler's own check. */
  protected abstract check(context: ValidationContext): readonly Finding[];

  /** Whether later handlers should run, given everything found so far. */
  protected shouldContinue(_findings: readonly Finding[]): boolean {
    return true;
  }
}
