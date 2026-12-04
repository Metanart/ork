# 0020. The delivery pipeline is composed from labels that describe the task

- Status: accepted
- Date: 2026-12-03
- Its point on delivery without a policy is superseded by [0021](0021-no-delivery-without-a-policy.md).

## Context

[0014](0014-agent-driven-delivery.md) delivers every unit of work through one pipeline. The kind of work picks the route, and the critique and the security review run only when the caller asks for them. Nothing on an issue says how much checking it needs, so the depth of the pipeline is not tuned to the task.

The owner wants the pipeline tuned per task: a shorter one for simple work, more steps such as an architectural review, or more review rounds, for work that needs them. The [intent](../project/intent.md) already asks that the strictness of the process depend on the work.

## Options considered

- **One pipeline for every task, with optional steps added by the caller.** The current state. It gives no way to tune the pipeline from the task itself.
- **Several delivery managers, one per level of complexity.** The arguments of the agent, accepted by the owner:
  - most of the process is the same at every level (briefing, snapshots, the review loop, the run record), and copies of it would drift apart;
  - choosing a manager needs a dispatcher, which is a flexible manager one level up;
  - work between two levels falls between two managers.
- **Labels that name pipeline steps**, such as one that asks for an architectural review. The arguments of the agent, accepted by the owner:
  - the labels are set when the task is planned, when the least is known about it;
  - the knowledge of the pipeline would be spread over many issues, and changing the pipeline would mean relabeling them.
- **One criterion of complexity**, either the size of the work or its risk. The owner chose a matrix of criteria instead.
- **Fields of GitHub Projects or issue types instead of labels.** The arguments of the agent:
  - the fields of a project are not on the issue, the issue templates cannot set them, and an agent reads and writes them only through the project;
  - custom issue types need an organization, and the default ones, `Task`, `Bug` and `Feature`, do not cover the kinds of work.
- **Labels of the kind of work without a prefix**, as they are today. The owner chose one form for all labels.

## Decision

- An issue carries labels that describe the task, never the steps of its pipeline.
- The strictness of the pipeline follows a matrix of criteria, not a single one. Each criterion is a family of labels with its own levels, and an issue has exactly one label of each criterion.
- `area:` labels name the parts of the project the work touches; an issue has one or more. Labels of cross-cutting concerns, such as security, mark what neither the matrix nor the areas show; an issue has none or more.
- Every label has a prefix that names its dimension, and each prefix says how many of its labels an issue may carry. The labels of the kind of work move to `kind:`. `delivery:`, `owner:` and `agent:` keep their prefixes: the prefix of `owner:` and `agent:` also says who may set the label, and the rule that agents never set `owner:` labels relies on it.
- An epic is marked `group:epic`, because it is not a kind of work: it groups units of work, which are its sub-issues. An epic is not delivered and carries no labels of the pipeline; its units of work do.
- The default labels of GitHub that no issue used were deleted on 2026-12-03.
- A delivery policy of the project maps the labels to the pipeline: which steps run, such as an architectural review before the work, a critique of the plan and of the result, a security review; how many review rounds are allowed; and how capable the models of the agents are. Where the policy is kept is left to the specification.
- A floor of checks runs whatever the labels say: tests first, the code review, and `pnpm test`, `pnpm typecheck` and `pnpm build`. Labels only add steps above the floor.
- One delivery manager composes the pipeline from the policy and stays free of project specifics. Without a policy it runs the full pipeline.
- After the work, the manager compares the labels with the actual diff. When the diff touches more than the labels say, it raises the pipeline to match and reports which labels have to change. It never lowers the pipeline and does not change labels itself.
- The planner sets these labels when it creates an issue, with the reason in one line, as it does for `delivery:`. The owner may change them.
- The run record carries the labels, so that the policy can be corrected from the records.

Assumptions:

- The criteria of the matrix are the size of the work and its risk, with uncertainty counted as risk.
- The labels that Dependabot sets today, `dependencies` and `github_actions`, are replaced through its configuration by labels of the same form.
- The policy states how capable a model has to be without naming a particular agent tool or model, because the agent tool is not fixed.

## Consequences

- The pipeline can be tuned for a task without changing the agents, and the tuning can be checked against the run records.
- A wrong label costs extra steps or misses steps above the floor, never the floor itself.
- Planning gets more work: every issue needs its criteria, areas and concerns.
- The issue templates, `CLAUDE.md` and the existing issues move to the `kind:` and `group:epic` labels. The run records written before this decision keep the old names.

## Reopen if

Not recorded.
