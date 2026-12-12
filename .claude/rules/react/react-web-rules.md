---
paths:
  - 'apps/client/**'
  - 'packages/design-system/**'
---

# React Web Rules

## DOM Access

- Avoid direct DOM manipulation.
- Do not store UI state in refs.

## Events and Timers

- Prefer React event props.
- Attach manual listeners in effects.
- Remove listeners and clear timers in effect cleanup.

## Navigation

- Use the application router for internal navigation.

## Forms

- Do not mix controlled and uncontrolled inputs.

## Persistence

- Handle missing or invalid stored data.

## Third-Party DOM Libraries

- Isolate DOM libraries inside dedicated components.
