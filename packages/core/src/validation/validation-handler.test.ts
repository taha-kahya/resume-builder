import { describe, expect, it } from 'vitest';

import { aDocumentContent } from '../testing/index.ts';
import type { Finding } from './finding.ts';
import { ValidationHandler, type ValidationContext } from './validation-handler.ts';

const context: ValidationContext = { content: aDocumentContent(), now: new Date('2026-06-15') };

function aFinding(message: string): Finding {
  return { code: 'missing-field', severity: 'error', message, path: null };
}

/** Reports fixed findings, and stops the chain when told to. */
class FixedHandler extends ValidationHandler {
  constructor(
    private readonly findings: readonly Finding[],
    private readonly stop = false,
  ) {
    super();
  }

  protected check(): readonly Finding[] {
    return this.findings;
  }

  protected override shouldContinue(): boolean {
    return !this.stop;
  }
}

describe('ValidationHandler', () => {
  it('collects the findings of every handler, in chain order', () => {
    const head = new FixedHandler([aFinding('first')]);
    head.setNext(new FixedHandler([])).setNext(new FixedHandler([aFinding('third')]));

    expect(head.handle(context).map((finding) => finding.message)).toEqual(['first', 'third']);
  });

  it('lets a handler stop the request from reaching later handlers', () => {
    const head = new FixedHandler([aFinding('first')], true);
    head.setNext(new FixedHandler([aFinding('never')]));

    expect(head.handle(context).map((finding) => finding.message)).toEqual(['first']);
  });

  it('keeps findings passed in from earlier handlers', () => {
    const handler = new FixedHandler([aFinding('mine')]);

    expect(handler.handle(context, [aFinding('earlier')]).map((f) => f.message)).toEqual([
      'earlier',
      'mine',
    ]);
  });
});
