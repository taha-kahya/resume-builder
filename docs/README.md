# Documentation

Index of the project documentation. Each document opens with a short summary of what it covers.

## Suggested reading order

1. **[Product overview](product/overview.md)**: the problem, the vision and the glossary. Read this first; the terms defined there are used everywhere else.
2. **[Features](product/features.md)**: every feature, with user stories and acceptance criteria.
3. **[Architecture overview](architecture/overview.md)**: how the system fits together.
4. **[Design patterns](design-patterns/README.md)**: the six patterns at the heart of the design.
5. The remaining architecture docs and the decision records, as needed.

## Contents

### Product
| Document | Covers |
|---|---|
| [overview.md](product/overview.md) | Problem, vision, users, scope, glossary |
| [features.md](product/features.md) | Feature specs, user stories, acceptance criteria |
| [ui-design.md](product/ui-design.md) | Visual direction, design tokens, screen layouts, signature interactions |

### Architecture
| Document | Covers |
|---|---|
| [overview.md](architecture/overview.md) | System diagram, monorepo layout, components, main data flows |
| [tech-stack.md](architecture/tech-stack.md) | Each technology, its role and why it was chosen |
| [data-model.md](architecture/data-model.md) | Database schema, document content schema, profile sync, placeholders |
| [frontend.md](architecture/frontend.md) | Routes, feature modules, editor state, preview and export |
| [backend.md](architecture/backend.md) | NestJS modules, layering, auth, REST endpoints |

### Design patterns
| Document | Pattern |
|---|---|
| [README.md](design-patterns/README.md) | Summary and how the patterns interact |
| [command.md](design-patterns/command.md) | Command |
| [memento.md](design-patterns/memento.md) | Memento |
| [prototype.md](design-patterns/prototype.md) | Prototype |
| [strategy.md](design-patterns/strategy.md) | Strategy |
| [adapter.md](design-patterns/adapter.md) | Adapter |
| [chain-of-responsibility.md](design-patterns/chain-of-responsibility.md) | Chain of Responsibility |

### Decisions
Architecture Decision Records: why things are the way they are. See the [ADR index](decisions/README.md).

### Engineering
| Document | Covers |
|---|---|
| [code-quality.md](code-quality.md) | Coding principles, conventions, code smells to avoid, review checklist |
| [development.md](development.md) | Local setup, scripts, testing, Git workflow |

## Conventions for these docs

- **Diagrams** are written in [Mermaid](https://mermaid.js.org/) so GitHub renders them and they live next to the text.
- **Code paths are links** to the files in this repository. Ideas that were designed but not built are listed as such (e.g. the stretch features in [features.md](product/features.md#stretch)), never described as if they existed.
- **Each fact lives in one place.** For example, the endpoint list lives only in [backend.md](architecture/backend.md), and other docs link to it.
- **Terminology** follows the [glossary](product/overview.md#glossary). "CV" and "resume" mean the same thing; in code the entity is called a **document**.
