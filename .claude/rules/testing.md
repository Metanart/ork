---
paths:
  - '**/*.test.ts'
  - '**/*.test-d.ts'
  - '**/test/fixtures/**'
  - '**/*.test.tsx'
  - '**/*.stories.tsx'
---

# Testing conventions

## Layout

- Tests live next to the code they test: `src/<unit>/<unit>.test.ts` and `src/<unit>/<unit>.test-d.ts`.
- Each unit has its own test file. Do not collect the tests of several units in one file. A test file next to a package entry point covers only the entry point itself.
- Shared fixtures live in `test/fixtures` of the package.
- Test files are excluded from the build output.

## Naming and structure

- `describe` names the unit or function under test. `it` states one behavior as a short English sentence.
- One behavior per test. Arrange, act, assert, in that order.
- Tests are independent: each test creates its own objects and fixtures, shares no mutable state and does not depend on execution order.

## Assertions

- Check errors by code and fields through the package's error assertion helper, never by message text.
- Assert asynchronous failures with `rejects`; await every promise a test creates.
- No snapshot tests of data or markup: they pin output, not behavior. Visual regression tests of UI are the one exception, described below.

## Test doubles

- Do not mock the project's own modules. Use real implementations.
- Replace only external boundaries: network, file system, time, randomness.
- Prefer hand-written fakes over module mocking. Use fake timers instead of real waits.

## Type tests

- Type tests use Vitest `expectTypeOf` and `assertType`.
- Expected compile errors use `@ts-expect-error` directives. They are compiler directives, not comments, and are allowed in type tests.

## Visual regression tests

Visual regression tests compare how a UI component looks in a given state with an approved baseline image.

- They cover the look of UI components only. Data, markup and the output of functions are not checked this way.
- Every visual test renders one story: one state or variant of one component. A state without a story has no visual test.
- They add to behavior and accessibility tests and never replace them. A behavior is tested through props, events and what the user can observe, whether or not it has a visual test.
- Rendering is deterministic: fixed fonts, viewport, theme, time and data, animations and transitions turned off, no network.
- A baseline changes only together with the change that causes it. The PR lists every changed baseline and says why each one changed. An unexplained change is a failure, not a new baseline.
- A visual test that fails is never fixed by updating its baseline without checking the difference.
