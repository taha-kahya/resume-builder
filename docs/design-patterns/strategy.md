# Strategy

> **Intent:** Define a family of algorithms, encapsulate each one, and make them **interchangeable**. Strategy lets the algorithm vary independently from the clients that use it.

## Problem in this application

Users choose between layouts, such as single-column and two-column with a sidebar, and can switch at any time **without re-entering or losing content** ([F5](../product/features.md#f5-templates-and-customization-)).

Without Strategy, layout logic turns into `if (layout === 'two-column') … else …` branches scattered through the rendering code. Every new layout would touch all of them (the *switch statements* / *shotgun surgery* code smells).

## Participants

| GoF role | Our class | Responsibility |
|---|---|---|
| **Strategy** | `LayoutStrategy` interface | `arrange(content): RenderNode[]`: the page body for resolved content |
| **ConcreteStrategy** | `SingleColumnLayout`, `TwoColumnLayout` (a new layout is one more class, registered in `default-layouts.ts`) | Decide where each section goes on the page |
| **Context** | `RenderPipeline` | Resolves placeholders, removes hidden and empty sections, looks up the strategy for `content.layout.id` in the `LayoutRegistry`, delegates to it and wraps the result in a `RenderTree` |

Shared building blocks (`layout/section-blocks.ts`: `buildSectionBlock`, `buildNameBlock`, `buildContactBlock`, i.e. how one experience entry or skill group becomes render nodes) are used by every layout. Each entry kind has one builder in a typed lookup map, so a new section kind is a compile error until it has one. A strategy decides **placement**; it doesn't duplicate how sections are rendered.

## Class diagram

```mermaid
classDiagram
    class LayoutStrategy {
        <<interface>>
        +id: LayoutId
        +displayName: string
        +description: string
        +arrange(content: ResolvedContent) RenderNode[]
    }
    class SingleColumnLayout {
        +arrange(content) RenderNode[]
    }
    class TwoColumnLayout {
        -sidebarKinds: SectionKind[]
        +arrange(content) RenderNode[]
    }
    class LayoutRegistry {
        -strategies: Map~LayoutId, LayoutStrategy~
        +register(strategy)
        +get(id: LayoutId) LayoutStrategy
        +list() LayoutStrategy[]
    }
    class RenderPipeline {
        <<context>>
        -registry: LayoutRegistry
        +render(content: DocumentContent) RenderTree
    }
    class SectionBlocks {
        <<module>>
        +buildSectionBlock(section) ColumnNode
        +buildNameBlock(personal) ColumnNode
        +buildContactBlock(personal, direction) RenderNode
    }

    LayoutStrategy <|.. SingleColumnLayout
    LayoutStrategy <|.. TwoColumnLayout
    LayoutRegistry o-- LayoutStrategy
    RenderPipeline --> LayoutRegistry
    SingleColumnLayout ..> SectionBlocks
    TwoColumnLayout ..> SectionBlocks
```

## Flow

```mermaid
flowchart LR
    content[DocumentContent] --> resolve[resolvePlaceholders]
    resolve --> ctx["RenderPipeline<br/>registry.get(layout.id)"]
    ctx --> s1[SingleColumnLayout]
    ctx --> s2[TwoColumnLayout]
    s1 --> tree[RenderTree]
    s2 --> tree
    tree --> adapter["→ Adapter"]
```

## The `RenderTree`

Strategies output a small, **layout-neutral** tree of nodes. It's plain data, with no PDF or React types:

```ts
// packages/core/src/rendering/render-tree.ts (simplified)
type RenderNode =
  | { type: 'row'; children: RenderNode[]; gap: SpacingToken; justify?: 'start' | 'between' }
  | { type: 'column'; children: RenderNode[]; gap: SpacingToken;
      widthRatio?: number; tint?: boolean; keepTogether?: boolean; sectionId?: SectionId }
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'text'; text: string; tone: 'body' | 'muted' | 'accent'; bold?: boolean; italic?: boolean }
  | { type: 'list'; items: string[] }
  | { type: 'link'; text: string; href: string }
  | { type: 'divider' };

interface RenderTree { pageSize: 'A4'; theme: Theme; body: RenderNode[] }
```

- `row` with `justify: 'between'` puts an entry's title left and its dates right.
- `column.keepTogether` stops one entry from splitting across pages; `tint` marks a sidebar; `sectionId` lets findings point at the page.
- Small constructors (`row`, `column`, `text`… in `rendering/nodes.ts`) return nothing for empty values, so a missing field never leaves an empty line.

This contract between [Strategy](strategy.md) and [Adapter](adapter.md) is what lets each side be tested and replaced independently.

## Design details

- **Switching layout changes data, not content.** `ChangeLayoutCommand` only replaces `content.layout.id`, so switching back and forth is lossless and undoable.
- **No switch on layout id anywhere.** Adding a layout means one new class plus one `register` call in `createLayoutRegistry()` (open/closed principle).
- **Pure functions.** `arrange` has no side effects, so layouts are tested by comparing trees.
- **Shared rules live in the context.** Hidden sections and sections with nothing in them are removed by the pipeline, so no layout can forget to.
- **Template = strategy + theme.** A template is just `{ layoutId, defaultTheme }`, so no extra class hierarchy is needed.

## Code location and tests

| What | Where |
|---|---|
| Strategy | [`layout-strategy.ts`](../../packages/core/src/layout/layout-strategy.ts) |
| Concrete strategies | [`single-column-layout.ts`](../../packages/core/src/layout/single-column-layout.ts), [`two-column-layout.ts`](../../packages/core/src/layout/two-column-layout.ts), sharing [`section-blocks.ts`](../../packages/core/src/layout/section-blocks.ts) |
| Context | [`render-pipeline.ts`](../../packages/core/src/layout/render-pipeline.ts), with [`layout-registry.ts`](../../packages/core/src/layout/layout-registry.ts) and [`default-layouts.ts`](../../packages/core/src/layout/default-layouts.ts) |
| `RenderTree` types | [`render-tree.ts`](../../packages/core/src/rendering/render-tree.ts) |
| Template pickers (new-CV wizard, Design panel) | [`layout-options.ts`](../../apps/web/src/features/documents/layout-options.ts): built from `createLayoutRegistry().list()`, so each layout's name and description live only in its class |

Tests (next to each file in [`layout/`](../../packages/core/src/layout/): `single-column-layout.test.ts`, `two-column-layout.test.ts`, `section-blocks.test.ts`, `render-pipeline.test.ts`):
- each layout: a sample document produces the expected tree;
- `TwoColumnLayout` puts skills and contact in the sidebar and everything else in the main column;
- hidden sections appear in no layout;
- the registry throws a clear error for an unknown layout id.

## Trade-offs and alternatives

| Alternative | Why not |
|---|---|
| **Conditionals in one renderer** | The code smell this pattern exists to remove. |
| **One React component per layout**, rendering react-pdf directly | Layouts would be tied to the PDF library, and couldn't be tested without rendering a PDF. |
| **CSS-only layouts** | The PDF library has its own layout engine; app CSS doesn't apply to it. |

**Cost:** an extra intermediate representation (`RenderTree`). It pays off by decoupling layouts from the PDF library ([Adapter](adapter.md)).
