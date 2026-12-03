# ork

## Language

All documents in the project are written in English only.

## Comments and documentation

Do not add comments to code and do not write documentation unless explicitly asked to.

## Commits

Do not add `Co-Authored-By` or any other co-author or attribution lines to commit messages.

## Kinds of work

Every unit of work has one kind. The kind sets its issue template in `.github/ISSUE_TEMPLATE/`, its label, its branch type and its PR template in `.github/PULL_REQUEST_TEMPLATE/`.

| Kind                      | Covers                                                                                                      | Issue template  | Label            | Branch   | PR template     |
| ------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------- | ---------------- | -------- | --------------- |
| Feature                   | new or changed behavior of the public API                                                                   | `feature.md`    | `feature`        | `feat/`  | `feature.md`    |
| Bug                       | behavior that is wrong                                                                                      | `bug.md`        | `bug`            | `fix/`   | `bugfix.md`     |
| Technical task            | internal work with logic and no change of public behavior: performance, migrations                          | `tech.md`       | `tech`           | `chore/` | `tech.md`       |
| Refactoring               | a change of structure that keeps the behavior                                                               | `refactor.md`   | `refactor`       | `chore/` | `refactor.md`   |
| UI and design system      | components, design tokens, styles, Storybook stories, visual regression tests                               | `ui.md`         | `ui`             | `feat/`  | `ui.md`         |
| Unit tests                | new tests for behavior of one unit that exists and is not covered                                           | `unit-tests.md` | `unit-tests`     | `chore/` | `unit-tests.md` |
| Integration and e2e tests | new tests for existing behavior across units, packages or modules, or of the whole system in a real runtime | `e2e-tests.md`  | `e2e-tests`      | `chore/` | `e2e-tests.md`  |
| Infrastructure            | CI, build, tooling, configuration, dependencies                                                             | `infra.md`      | `infrastructure` | `chore/` | `infra.md`      |
| Documentation             | a README, a guide or a reference                                                                            | `docs.md`       | `documentation`  | `chore/` | `docs.md`       |

- An epic is not a kind of work. It groups units of work of any kinds, from `epic.md` with the `epic` label.
- A bug that has to be fixed on a released version goes on a `hotfix/` branch with `hotfix.md`. A release goes on a `release/` branch with `release.md`.
- Agent branches (`ai/`, `claude/`, `copilot/`, `cursor/`, `codex/`) take the PR template of the kind of their work.
- A change with no issue takes the PR template of the kind it would have.

## Worktrees

Every new task is done in its own git worktree, on its own branch, and is delivered as its own pull request. This holds for every agent.

- Before the first change, create a worktree under `.claude/worktrees/` with a new branch from the current `origin/main`. The branch is named by the kind of work.
- Change files only inside that worktree. Do not change the main checkout or the worktree of another task, and do not add the task to a branch or a pull request that exists for other work.
- A new worktree has no installed dependencies. Install them before the first commit: the git hooks need them.
- When the work is done, push the branch and open a pull request for it.
- A follow-up to a task whose pull request is still open, such as a fix after a review, is not a new task. It continues in the worktree and the pull request of that task.
- After the pull request of a task is merged, remove its worktree. Before removing it, make sure it holds no uncommitted changes and no commits that were not pushed.
- An agent started by another agent works in the worktree of the agent that started it.
- A task that changes no files, such as a question, a review or an investigation, needs no worktree.

## Pull requests

Write the PR description from the PR template of the kind of work. Fill every section and remove the HTML comments. A PR that delivers an issue closes it with `Closes #<number>` in the description.

## Specifications

Specifications are kept as GitHub issues in this repository, not as local files.

- A single unit of work is an issue from the template of its kind.
- An epic is an issue from `epic.md`. Each of its units of work is a sub-issue of it, from the template of its own kind.
- Create issues with `gh issue create --template`, and link a sub-issue to its epic through the sub-issues API with `gh api`.
- The issues are created only after the user approves the draft.
- A change to a specification is an edit of the issue body, followed by a comment that says what changed and why.
- `docs/epics/` holds specifications written before this rule. They stay where they are until they are moved to issues.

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
