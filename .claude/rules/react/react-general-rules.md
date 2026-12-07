---
paths:
  - 'apps/client/**'
  - 'packages/design-system/**'
---

# React General Rules

## Components

- Prefer functional components. Avoid class components.
- Each component should have a single responsibility.
- Separate UI from business logic.

## Naming

- Name components in PascalCase: `UserCard`.
- Name component files in kebab-case, like all files: `user-card.tsx`.
- Start hook names with `use`: `useUser`.
- Start event handler props with `on` and handlers with `handle`: `onSelect`, `handleSelect`.

## State

- Derive computed values instead of storing them in state.
- Avoid duplicated state.

## Hooks

- Call hooks only at the top level.
- Extract shared logic into custom hooks.

## Effects

- Use effects only for side effects.
- Keep dependency arrays complete and correct.

## Rendering

- Render must remain pure.

## Lists

- Use stable keys for list rendering.
