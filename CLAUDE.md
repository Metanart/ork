# ork

## Project stage

The project is an early prototype. Its architecture, its structure and its rules are the current best guess. They change often, in parts or as a whole.

- A rule or an existing structure is not a reason to write worse code. When following one makes the solution worse, say so and propose the better option: what is wrong, what to change and which files it touches.
- A change of structure that the task needs and that stays within the task is part of the task, even when it touches several files. The pull request says what was restructured and why.
- A change of structure that goes beyond the specification, such as a change of a public API, of another module or of a rule, is proposed first and done after the owner's answer.
- An improvement the task does not need is proposed as a unit of work of its own.
- A rule that turns out wrong is changed, not worked around.

## Language

All documents in the project are written in English only.

## Comments and documentation

Do not add comments to code and do not write documentation unless explicitly asked to.

## Commits

Do not add `Co-Authored-By` or any other co-author or attribution lines to commit messages.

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
- `pnpm test`, `pnpm typecheck` and `pnpm build` pass before a task is handed over.
- Only changes without logic may be made without tests: documentation, configuration, build settings.

## Done

A task is done when its result serves the goal the task was set for. Passing checks are required but do not make a task done.

- When the goal of a task is not clear, ask before starting.
- The result meets every point of the specification of the task.
- The result is verified in use, not only through tests: run it, call it or open it, the way its user would.
- `pnpm test`, `pnpm typecheck` and `pnpm build` pass.
- The report says what was not verified and why.
