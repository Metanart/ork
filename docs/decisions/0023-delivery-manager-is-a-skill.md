# 0023. The delivery manager is a skill that also runs the workspace of the delivery

- Status: accepted, partly superseded by [0024](0024-delivery-removes-a-stale-approval.md)
- Date: 2026-12-04

## Context

Three levels run a delivery today:

1. **A session started for the unit of work.** It is the caller: it prepares the worktree and the branch, sets the `agent:` labels, opens the pull request and merges it as `CLAUDE.md` says.
2. **The `delivery-manager` agent, a subagent of that session.** It composes and runs the pipeline under the delivery policy, free of project specifics. It is forbidden to create branches, change labels, push or merge.
3. **The agents that do the work and the agents that review it.**

The first deliveries under this scheme, #85 and #86, showed its costs:

- the session mostly waits for the manager and relays its report, and spends tokens on it;
- the specification is retold to the manager once more, the kind of retelling that the manager itself must not do to its agents;
- both deliveries stopped on contradictions in the specification. To continue, each session started a new `delivery-manager` instance, which rebuilt its state from the issue, the working tree and the run record, and counted the review rounds from zero again;
- the steps of the caller exist as rules in `CLAUDE.md` and as briefs written for each session, not as one procedure.

The manager could only be a subagent: a new session cannot be started as an agent.

## Options considered

- **Keep the three levels.** The costs above stay.
- **Keep the agent and write the caller's steps down as a skill.** Proposed by the agent. It writes the workspace steps once, but keeps the extra level, its relaying and its loss of state at every stop. The owner rejected it: "Нахера эти лишние прослойки и траты токенов?"
- **Start the delivering session as the `delivery-manager` agent.** Not possible with the tools that start sessions.

## Decision

- **The delivery manager is a skill.** The session that delivers a unit of work runs it itself. The `delivery-manager` agent is removed.
- **The skill also runs the workspace of the delivery**, as the project's instructions say:
  - the worktree and the branch from the current main branch;
  - the installation of dependencies;
  - the `agent:` labels, and the lowering of the delivery level;
  - the pull request from the template of the kind;
  - the merge as the labels allow;
  - the removal of the worktree after the merge.
- **The `owner:` labels stay the owner's.** The skill never adds or removes them.
- **The skill stays free of project specifics, as the agents do** ([0014](0014-agent-driven-delivery.md)). Everything specific to the project comes from the project's instructions and its delivery policy.
- **The checks stay independent.** The agents that do the work and the reviewing agents remain separate subagents with their own context, as [0014](0014-agent-driven-delivery.md) decided.
- **One session per unit of work.** The skill runs in a new session started for one unit of work, so that the conversation of another session does not colour the briefs.
- **A stop is resolved in place.** When the delivery needs the owner's answer, the session asks and continues with its state and its count of review rounds.
- **0020 and 0022 hold for the skill** as they held for the agent: [0020](0020-pipeline-composed-from-task-labels.md) for composing the pipeline from the labels, [0022](0022-no-delivery-without-a-policy.md) for refusing to deliver without a policy.

## Consequences

- One level fewer: nothing is relayed between the session and the manager, and the brief is not retold once more.
- A delivery can be started the same way by the owner, by another session or by automation, by running the skill for an issue.
- The context of the delivering session holds the whole run: the reports of every agent and every round. A long delivery grows that context.
- The skill must not be run inside a long conversation about other work. That is ruled out by the rule of one session per unit of work.
- The units of work of epic #84 that change `.claude/agents/delivery-manager.md` (#87 to #90) change the skill instead, after a unit that moves the manager into it. #85 and #86 finish under the current scheme.

## Reopen if

Not recorded.
