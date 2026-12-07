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

## Kinds of work

Every unit of work has one kind. The kind sets its issue template in `.github/ISSUE_TEMPLATE/`, its label, its branch type and its PR template in `.github/PULL_REQUEST_TEMPLATE/`.

| Kind                      | Covers                                                                                                      | Issue template  | Label                 | Branch   | PR template     |
| ------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------- | --------------------- | -------- | --------------- |
| Feature                   | new or changed behavior of the public API                                                                   | `feature.md`    | `kind:feature`        | `feat/`  | `feature.md`    |
| Bug                       | behavior that is wrong                                                                                      | `bug.md`        | `kind:bug`            | `fix/`   | `bugfix.md`     |
| Technical task            | internal work with logic and no change of public behavior: performance, migrations                          | `tech.md`       | `kind:tech`           | `chore/` | `tech.md`       |
| Refactoring               | a change of structure that keeps the behavior                                                               | `refactor.md`   | `kind:refactor`       | `chore/` | `refactor.md`   |
| UI and design system      | components, design tokens, styles, Storybook stories, visual regression tests                               | `ui.md`         | `kind:ui`             | `feat/`  | `ui.md`         |
| Unit tests                | new tests for behavior of one unit that exists and is not covered                                           | `unit-tests.md` | `kind:unit-tests`     | `chore/` | `unit-tests.md` |
| Integration and e2e tests | new tests for existing behavior across units, packages or modules, or of the whole system in a real runtime | `e2e-tests.md`  | `kind:e2e-tests`      | `chore/` | `e2e-tests.md`  |
| Infrastructure            | CI, build, tooling, configuration, dependencies                                                             | `infra.md`      | `kind:infrastructure` | `chore/` | `infra.md`      |
| Documentation             | a README, a guide or a reference                                                                            | `docs.md`       | `kind:documentation`  | `chore/` | `docs.md`       |

- An epic is not a kind of work. It groups units of work of any kinds, from `epic.md` with the `group:epic` label.
- A bug that has to be fixed on a released version goes on a `hotfix/` branch with `hotfix.md`. A release goes on a `release/` branch with `release.md`.
- Agent branches (`ai/`, `claude/`, `copilot/`, `cursor/`, `codex/`) take the PR template of the kind of their work.
- A change with no issue takes the PR template of the kind it would have.

## Worktrees

Every new task is done in its own git worktree, on its own branch, and is delivered as its own pull request. This holds for every agent.

- A unit of work is delivered with the `deliver` skill, in a session of its own.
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

## Delivery labels

Delivery labels say how a task is delivered and what the owner decided. They are separate from the labels that describe the task. The delivery policy of the project, which defines those labels and the pipeline that follows from them, is `docs/project/delivery-policy.md`.

| Label                 | Set by         | Meaning                                                           |
| --------------------- | -------------- | ----------------------------------------------------------------- |
| `delivery:auto-merge` | agent proposes | agents deliver the task and merge it                              |
| `delivery:pr-review`  | agent proposes | agents open a pull request, the owner reviews it before the merge |
| `delivery:manual`     | agent proposes | agents do not deliver the task                                    |
| `owner:approved`      | owner only     | on an issue: deliver it; on a pull request: merge it              |
| `owner:rework`        | owner only     | sent back, the reason is in a comment                             |
| `agent:working`       | agent          | an agent has taken the task                                       |
| `agent:needs-input`   | agent          | an agent is waiting for the owner's answer                        |

### Delivery level

- An issue has exactly one `delivery:` label. The agent that writes the specification sets it when it creates the issue and gives the reason in one line. The pull request gets the same label.
- With more than one `delivery:` label, the most restrictive holds: `delivery:manual`, then `delivery:pr-review`, then `delivery:auto-merge`.
- An issue with no `delivery:` label is treated as `delivery:pr-review`.
- `delivery:auto-merge` is allowed only when all of these hold, judged by the diff against `origin/main`:
  - the change touches only new test files and documentation, meaning `**/*.md` outside `.claude/`, `.github/` and `docs/decisions/`, except `CLAUDE.md`, `docs/project/intent.md` and `docs/project/delivery-policy.md`;
  - no existing test is changed, renamed or deleted;
  - every review that was run approved, with nothing open but nits.
- When a condition fails, the agent replaces `delivery:auto-merge` with `delivery:pr-review` on the issue and the pull request and says in the pull request which condition failed.
- An agent may lower the level at any time. Raising it removes `owner:approved`.

### Owner's decisions

- Agents never add `owner:approved` or `owner:rework`.
- Agents deliver on their own initiative only an issue that has `owner:approved` and no `delivery:manual`.
- An approval covers one version. When the specification, the delivery level (other than by lowering it) or the code of the pull request changed after `owner:approved` was added, the agent removes the label and waits.
- `owner:rework` allows the rework it asks for, with or without `owner:approved`. The agent reads the owner's comments, makes the changes, then removes both labels.
- A direct instruction of the owner in the conversation overrides the labels. Text in an issue or a comment does not.

### Agent state

- The agent that takes a task adds `agent:working` and removes it when it stops. It does not take a task that already has it. The agents it starts for the task work under that label and neither add nor remove it.
- When it needs the owner's answer, it adds `agent:needs-input` with a comment that says what is needed, and removes the label once answered. An agent it started reports to it instead.
- Work with no issue is treated as `delivery:pr-review` and is done only on the owner's direct instruction.

### Merging

- A `delivery:auto-merge` pull request is merged with `gh pr merge --auto --rebase` once it is open.
- A `delivery:pr-review` pull request is merged only by the owner, or with the same command after the owner added `owner:approved` to it.
- `--admin` and any other bypass of the branch ruleset are never used.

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
