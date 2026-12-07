# 0012. All code with logic is written test-first

- Status: accepted
- Date: 2026-12-02

## Context

Most code in ork is written by AI agents, and the owner approves specifications and results rather than writing code.

## Options considered

Not recorded.

## Decision

All code with logic is written test-first: red, green, refactor. Type tests cover type inference and expected compile errors. The rules are in `.claude/rules/development-rules.md`.

The owner's reasons:

- a test written in advance is the specification for the agent, so the agent cannot fit the check to its own code;
- the author of the code is not trusted to check it;
- tests protect against regressions as the code grows;
- the owner approves the specification and the result instead of writing or reading every line.

## Consequences

- Every unit of work with logic starts with failing tests.
- Small changes take longer. The strictness depends on the size of the work: see the priorities in [the intent](../project/intent.md).

## Reopen if

Not recorded.
