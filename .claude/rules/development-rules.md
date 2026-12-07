# Development Rules

## Language

All documents in the project are written in English only.

## Comments and Documentation

Do not add comments to code and do not write documentation unless explicitly asked to.

## TDD

All code with logic is written test-first.

1. **Red.** Write a test that describes the required behavior first. Run it and make sure it fails for the expected reason, not because of a typo, an import or configuration.
2. **Green.** Write the minimal code that makes the test pass.
3. **Refactor.** Improve the code while all tests stay green.

Rules:

- Do not write implementation code unless a failing test requires it.
- A bug fix starts with a test that reproduces the bug.
- Tests verify behavior through the public API of a package or unit, not its internals. Errors are checked by code and fields, not by message text.
- Type tests (`*.test-d.ts`) cover types that compute a result (generics, inference, conditional and mapped types) and compile errors that no other code checks. A type that only restates its own definition is not tested.
- Only changes without logic may be made without tests: documentation, configuration, build settings.
