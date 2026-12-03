# Run: issue #18, snapshot of the acting module in one place

- Unit of work: GitHub issue #18 "Take the snapshot of the acting module in one place for all three kernel units"
- Kind: Technical task (label `tech`)
- Route: test-first (`test-writer`, then `logic-developer`), because the issue gives test scenarios
- Specification: GitHub issue `Metanart/ork#18`
- Date: 2026-12-03
- Outcome: approved
- Agent runs: `test-writer` 1, `logic-developer` 1, `code-reviewer` 1
- Review rounds: 1 (code review)
- Findings by severity: blocker 0, should fix 0, nit 0
- Findings by check: none
- Stops: none

## Findings

None. The code review of round 1 approved with the statement: "I found no blockers, nothing that should be fixed and no nits."

## Repeated runs

None.

## Disagreements

None between agents. `logic-developer` reported: "I found no test that looks wrong and no finding that needs a test first."

`test-writer` reported a mismatch between the specification and the code:

> **Extension point registry, dependencies and module id.** I added no tests. The issue says these "pass today and are not covered", but they have been covered since K6 (commit 341aafb), in `packages/kernel/src/extension-point/extension-point.test.ts`, `scoped access of a module`, lines 351 to 377

`code-reviewer` reported the same as a note about the specification, not a finding:

> In fact they have been covered since commit 341aafb (K6), and both tests are unchanged in this worktree [...] The caller may want to correct the issue text with a comment.

## Tests that passed without a red phase

`test-writer` reported the four type tests in `packages/kernel/src/key-access/key-access.test-d.ts`, `freezeActingModule types`: "They pass because declaring the stub's signature already satisfies them, and the project has no red-phase rule for type tests."

## Open at the end

- The issue text says the extension point registry scenarios are not covered, while tests for them have existed since commit 341aafb.
- `test-writer` named the snapshot function `freezeActingModule`, a name the issue does not give: "Please confirm or rename it."
