# ork — delivery policy

The labels that describe a task and the profile of the delivery that follows from them. This document is the only place where the labels of the pipeline and their meaning are written down. The reasons are in [ADR 0020](../decisions/0020-pipeline-composed-from-task-labels.md) and [ADR 0022](../decisions/0022-no-delivery-without-a-policy.md).

## Families

Each family says how many of its labels an issue carries.

| Family     | On an issue                  | Set by                       |
| ---------- | ---------------------------- | ---------------------------- |
| `kind:`    | exactly one, none on an epic | the issue template           |
| `group:`   | none or one                  | the issue template           |
| `size:`    | exactly one                  | the assessment, with reasons |
| `risk:`    | exactly one                  | the assessment, with reasons |
| `area:`    | one or more                  | the assessment, with reasons |
| `concern:` | none or more                 | the assessment, with reasons |

The assessment is made by the `planner` skill for an issue it creates, and by the `estimate-issue` skill for an issue that exists already. An epic carries `group:epic` and none of `kind:`, `size:`, `risk:`, `area:` and `concern:`: it is not delivered, its units of work are. The owner may change any of these labels. When the owner disagrees with a proposed label, the owner's choice is set.

## Size

- `size:s`: one area, a few files, up to three test scenarios.
- `size:m`: one or two areas, or up to eight test scenarios.
- `size:l`: more than that. The work is first considered for splitting: the `planner` splits it, and `estimate-issue` recommends splitting it with the `planner`. `size:l` is set only when the work cannot be split into units that can each be checked on their own.

## Risk

Uncertainty counts as risk.

- `risk:low`: follows a pattern that exists in the project, changes no public interface, easy to revert.
- `risk:medium`: a compatible change of a public interface, or a new mechanism inside one package.
- `risk:high`: the contracts or the lifecycle of the kernel, stored data, a change that breaks compatibility, security, or a specification with open questions.

## Areas

Each area names the paths it covers; the diff decides which areas a change touches.

| Area                 | Paths                                                                                                                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `area:kernel`        | `packages/kernel/**`                                                                                                                                                                                    |
| `area:contracts`     | `packages/contracts/**`                                                                                                                                                                                 |
| `area:api`           | `packages/api/**`                                                                                                                                                                                       |
| `area:database`      | `packages/database/**`                                                                                                                                                                                  |
| `area:design-system` | `packages/design-system/**`                                                                                                                                                                             |
| `area:modules`       | `modules/**`                                                                                                                                                                                            |
| `area:tooling`       | `packages/eslint-config/**`, `packages/tsconfig/**`, `packages/browser-testing/**`, `scripts/**`, `.github/**` other than the templates, the files at the root of the repository other than `CLAUDE.md` |
| `area:agents`        | `.claude/agents/**`, `.claude/skills/**`                                                                                                                                                                |
| `area:claude`        | `CLAUDE.md`, `.claude/**` other than the agents and the skills                                                                                                                                          |
| `area:process`       | `.github/ISSUE_TEMPLATE/**`, `.github/PULL_REQUEST_TEMPLATE/**`, `.github/pull_request_template.md`, `docs/project/**`, `docs/decisions/**`                                                             |

Paths that no area covers, such as the run records and the changesets, are left out of the comparison with the labels.

## Concerns

- `concern:security`: the work handles untrusted input, access control, secrets, files, the network or external processes.
- `concern:breaking`: the work breaks the compatibility of a published package.

## Floor

Whatever the labels say, every delivery runs the route of its kind with tests first where the route has them, the code review, and `pnpm test`, `pnpm typecheck` and `pnpm build`.

## Profiles

A profile is the set of steps above the floor.

| Profile    | Before the work     | After the code review | Review rounds | Model of the agents that do the work | Effort of the agents that do the work | Effort of the reviewing agents |
| ---------- | ------------------- | --------------------- | ------------- | ------------------------------------ | ------------------------------------- | ------------------------------ |
| `light`    | —                   | —                     | 2             | a faster one than the agent defines  | lower than the agent defines          | as the agent defines           |
| `standard` | —                   | critique              | 2             | as the agent defines                 | as the agent defines                  | as the agent defines           |
| `full`     | architecture review | critique              | 2             | the most capable                     | higher than the agent defines         | higher than the agent defines  |

The agents that do the work are `test-writer`, `logic-developer`, `ui-developer`, `docs-writer`, `infra-developer` and `bug-investigator`. The reviewing agents are `code-reviewer`, `critic`, `security-reviewer` and `architecture-reviewer`. Where an agent already has the highest or the lowest level, it keeps it.

The profile comes from size and risk:

|          | `risk:low` | `risk:medium` | `risk:high` |
| -------- | ---------- | ------------- | ----------- |
| `size:s` | `light`    | `standard`    | `full`      |
| `size:m` | `light`    | `standard`    | `full`      |
| `size:l` | `standard` | `full`        | `full`      |

and is raised, never lowered, by:

- `area:kernel`, `area:agents`, `area:claude` and `area:process`: at least `standard`;
- `concern:breaking`: `full`;
- `concern:security`: adds the security review after the critique, in any profile.

The reviewing agents keep the model their definition gives in every profile.

The architecture review lets the work start only with the verdict that the work fits the project. A verdict that asks for a change of the specification or a redesign stops the delivery.

## Missing labels

An issue that lacks a label of a required family (`kind:`, `size:`, `risk:` or `area:`), or carries more than one label of a family that allows exactly one (for example `risk:low` and `risk:high`), has not been assessed. Its delivery does not start: no agent runs, and the report names the missing and the doubled families. An instruction in the task does not replace the labels. Work with no issue, done on the owner's direct instruction, gets `full`.

## Raising during the delivery

After the work, the diff is compared with the labels. When it touches an area the labels do not name, or calls for a stricter size, risk or concern, the delivery runs as the stricter labels require. The delivery sets the stricter labels itself, on the issue and on the pull request, with a comment on the issue that gives the reason.

## Approval

A change of `size:`, `risk:`, `area:` or `concern:` that raises the profile or adds a step keeps `owner:approved`. A change that lowers it removes `owner:approved`, as a change of the specification does. Setting these labels on an issue that had none of them, with the owner's agreement, keeps `owner:approved`.
