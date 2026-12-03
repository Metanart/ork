---
paths:
  - '**/*.test.ts'
  - '**/*.test-d.ts'
  - '**/test/fixtures/**'
---

# Testing conventions

## Layout

- Tests live next to the code they test, in the same directory and with the same base name: `<name>.ts` is tested by `<name>.test.ts` and `<name>.test-d.ts`. In a package that is `src/<unit>/<unit>.test.ts` and `src/<unit>/<unit>.test-d.ts`.
- Each unit has its own test file. Do not collect the tests of several units in one file. A test file next to a package entry point covers only the entry point itself.
- Shared fixtures live in `test/fixtures` of the package, the module or the application.
- Test files are excluded from the build output.

## Naming and structure

- `describe` names the unit or function under test. `it` states one behavior as a short English sentence.
- One behavior per test. Arrange, act, assert, in that order.
- Tests are independent: each test creates its own objects and fixtures, shares no mutable state and does not depend on execution order.

## Assertions

- Check errors by code and fields through the package's error assertion helper, never by message text.
- Assert asynchronous failures with `rejects`; await every promise a test creates.
- No snapshot tests: they pin output, not behavior.

## Test doubles

- Do not mock the project's own code. Use real implementations.
- Replace only external boundaries: network, file system, time, randomness.
- Prefer hand-written fakes over replacing an import. Use fake timers instead of real waits.

## Type tests

- Type tests use Vitest `expectTypeOf` and `assertType`.
- Expected compile errors use `@ts-expect-error` directives. They are compiler directives, not comments, and are allowed in type tests.
