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

- The tests of a unit live next to the code they test. In a package that is `src/<unit>/<unit>.test.ts` and `src/<unit>/<unit>.test-d.ts`. In a module or an application, where a unit is a file in a layer directory, it is `<file>.test.ts` and `<file>.test-d.ts` next to `<file>.ts`.
- Each unit has its own test file. Do not collect the tests of several units in one file. A test file next to a package entry point covers only the entry point itself.
- A test of behavior that no single unit has is not a unit test. It is laid out as the section on integration and e2e tests describes.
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

## Integration and e2e tests

Integration and e2e tests check behavior that no single unit has: several units working together, several packages or modules, or the whole system in a real runtime.

- A test that stays inside one package, module or application lives in its `test/integration` directory, next to `test/fixtures`.
- A test that crosses packages or modules lives in a workspace package of its own and uses the others only through their public entry points.
- A file is named after the scenario it checks, never after a unit: `<scenario>.test.ts`.
- They add to unit tests and never replace them. A behavior of one unit is tested by the tests of that unit, whether or not an integration test passes through it.
- The other conventions hold: one behavior per test, real implementations of the project's own code, and only external boundaries replaced. In an e2e test nothing is replaced that the real runtime provides.

## Visual regression tests

Visual regression tests compare how a UI component looks in a given state with an approved baseline image.

- They cover the look of UI components only. Data, markup and the output of functions are not checked this way.
- Every visual test renders one story: one state or variant of one component. A state without a story has no visual test.
- They add to behavior and accessibility tests and never replace them. A behavior is tested through props, events and what the user can observe, whether or not it has a visual test.
- Rendering is deterministic: fixed fonts, viewport, theme, time and data, animations and transitions turned off, no network.
- A baseline changes only together with the change that causes it. The PR lists every changed baseline and says why each one changed. An unexplained change is a failure, not a new baseline.
- A visual test that fails is never fixed by updating its baseline without checking the difference.
