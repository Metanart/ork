# 0014. Work is delivered by role agents with independent checks

- Status: accepted
- Date: 2026-12-03

## Context

A reusable agent-driven development process is one of the two equal goals of ork.

## Options considered

Not recorded.

## Decision

- A unit of work is delivered by agents with separate roles. The agents that write tests, write code and review the result are different agents. Independent checks (review, critique, security review) run after the work. The agents are in `.claude/agents/`.
- Agents contain no project or epic specifics, so they can be reused in projects created from ork.

The owner's reasons:

- the author of the code is not trusted to check it;
- tests written in advance keep the agent from fitting the check to its code;
- the owner approves the specification and the result instead of writing code.

## Consequences

- More agent runs, and so more cost, for each unit of work.
- The strictness of the cycle depends on the size of the work: see the priorities in [the intent](../project/intent.md).

## Reopen if

Not recorded.
