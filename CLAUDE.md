# ork

## Language

All documents in the project are written in English only.

## Comments and documentation

Do not add comments to code and do not write documentation unless explicitly asked to.

## Commits

Do not add `Co-Authored-By` or any other co-author or attribution lines to commit messages.

## Pull requests

Write the PR description from the template in `.github/PULL_REQUEST_TEMPLATE/` that matches the branch type: `feature/` and `feat/` use `feature.md`, `bugfix/` and `fix/` use `bugfix.md`, `hotfix/` uses `hotfix.md`, `release/` uses `release.md`, `chore/` uses `chore.md`. For agent branches (`ai/`, `claude/`, `copilot/`, `cursor/`, `codex/`) pick the template by the nature of the change. Fill every section and remove the HTML comments.

## TDD

All code with logic is written test-first.

1. **Red.** Write a test that describes the required behavior first. Run it and make sure it fails for the expected reason, not because of a typo, an import or configuration.
2. **Green.** Write the minimal code that makes the test pass.
3. **Refactor.** Improve the code while all tests stay green.

Rules:

- Do not write implementation code unless a failing test requires it.
- A bug fix starts with a test that reproduces the bug.
- Tests verify behavior through the public API of a package or unit, not its internals. Errors are checked by code and fields, not by message text.
- TypeScript types are tested too: type inference and expected compile errors are covered by type tests (`*.test-d.ts`).
- A task is done only when `pnpm test`, `pnpm typecheck` and `pnpm build` pass.
- Only changes without logic may be made without tests: documentation, configuration, build settings.
