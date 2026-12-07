---
paths:
  - '**/*.test.ts'
  - '**/*.test.tsx'
  - '**/*.test-d.ts'
---

# Testing Rules

## Files

- Name test files `.test.ts`, or `.test.tsx` for components. Do not use `.spec`.
- Put a unit test file next to the code it tests: `user.ts` → `user.test.ts`, `user.test-d.ts`.
- Put e2e tests in `packages/browser-testing/specs/`.
- Do not create `__tests__` or `tests` folders.

## Behavior

- Each test verifies one behavior.
- Name tests by observable behavior.
- Test observable behavior, not implementation details.

## Determinism

- Do not depend on real time, randomness or system state. Use fake timers and mock randomness.

## Mocking

- Mock only external dependencies. Do not mock the project's own modules.
- Do not call real external systems in unit tests.

## Test Data

- Include only fields required for the test.

## Assertions

- Avoid weak assertions such as only defined or only truthy checks.

## Isolation

- Each test runs independently. Reset mocks and restore modified globals.

## Async

- Always await async operations.

## Error Cases

- Cover failure paths and boundary cases.
- Test invalid inputs only where data comes from outside as `unknown`.

## Structure

- Arrange, Act, Assert.

## Code Changes

- Update tests when behavior changes.
- Do not remove tests of behavior that still exists.
