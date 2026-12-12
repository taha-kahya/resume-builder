import type { LayoutId } from '../model/document-content.ts';
import type { LayoutStrategy } from './layout-strategy.ts';

export class UnknownLayoutError extends Error {
  constructor(readonly layoutId: string) {
    super(`No layout is registered as "${layoutId}"`);
    this.name = 'UnknownLayoutError';
  }
}

/** The available layouts by id. Adding a layout is one `register` call; nothing else changes. */
export class LayoutRegistry {
  private readonly strategies = new Map<LayoutId, LayoutStrategy>();

  register(strategy: LayoutStrategy): this {
    if (this.strategies.has(strategy.id)) {
      throw new Error(`A layout is already registered as "${strategy.id}"`);
    }
    this.strategies.set(strategy.id, strategy);
    return this;
  }

  /** Throws UnknownLayoutError if no layout has this id. */
  get(id: LayoutId): LayoutStrategy {
    const strategy = this.strategies.get(id);
    if (strategy === undefined) {
      throw new UnknownLayoutError(id);
    }
    return strategy;
  }

  /** In registration order, e.g. for a template picker. */
  list(): LayoutStrategy[] {
    return [...this.strategies.values()];
  }
}
