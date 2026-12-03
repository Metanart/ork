# Run record: issue #17, rollback subscriptions

## Header

- Unit of work: GitHub issue #17 of `Metanart/ork`, "Events published during a start rollback reach modules that were not started"
- Kind: Bug (label `bug`)
- Route: test-first (`test-writer`, then `logic-developer`); no `bug-investigator`, the issue states the cause
- Specification: GitHub issue #17 of `Metanart/ork` (no comments)
- Branch: `fix/issue-17-rollback-subscriptions`, from `origin/main` at `f0169c9`
- Date: 2026-12-03
- Outcome: approved
- Agent runs: `test-writer` 1, `logic-developer` 2, `code-reviewer` 2
- Review rounds: 2 (code review); no critique, no security review
- Findings by severity: blocker 0, should fix 2, nit 2 (the same nit reported in both rounds)
- Findings by check:
  - code review, project rules (`.claude/rules/naming.md`): 1 should fix
  - code review, PR template (`.github/PULL_REQUEST_TEMPLATE/bugfix.md`): 1 should fix
  - code review, complexity: 1 nit in round 1, repeated in round 2
- Stops: none

## Tests without a red phase

`test-writer` reported, of 7 added tests, 3 failing on assertions and 4 passing at once:

> Tests 4, 5, 6 and 7 pass against the current code, for the reasons given above. They guard against an over-broad fix. Tests 4 and 5/6 cover scenarios 3 and 4, which the issue itself says pass today.

These were named to `logic-developer` in its first run.

## Findings

### Round 1 (code review, verdict: changes requested)

1. Should fix, fixed by `logic-developer` (run 2):

   > `D:\Projects\ork\.claude\worktrees\issue-17-rollback-subscriptions\packages\kernel\src\kernel\kernel.ts:86` (and the call at line 110): the function `unsubscribeUnstartedModules` uses the verb `unsubscribe` with the object "modules". `.claude/rules/naming.md` (Verbs) fixes `subscribe`/`unsubscribe` to their own object, "a handler to an event", and the event bus method it calls is already named `unsubscribeModuleHandlers`. Suggested name: `unsubscribeUnstartedModuleHandlers`.

2. Should fix, fixed by `logic-developer` (run 2):

   > No changeset for `@ork/kernel`. The worktree has no new file in `.changeset/`, but `.github/PULL_REQUEST_TEMPLATE/bugfix.md:21` requires "A changeset is added for every affected package". The previous kernel fix added one (`73006a4`, `.changeset/check-module-definitions-at-start.md`, `'@ork/kernel': patch`). This is not one of the issue's completion criteria, but it is needed before the PR.

3. Nit, not fixed, still open:

   > Complexity, `kernel.ts:86-92`. `unsubscribeUnstartedModules` calls `eventBus.unsubscribeModuleHandlers` once for each module that was not started (U modules). Each call walks every key and re-filters that key's subscription list (`event-bus.ts`). The rollback cleanup therefore costs O(U·(K+S)) time, with K keys and S subscriptions in total, plus O(S) temporary arrays per call. One pass over the subscriptions with a set of module ids would cost O(M+K+S). It runs once per failed start, and the normal stop path (`stopModules`) has the same per-module pattern, so this is minor and fixing it would need a new event bus method.

   `logic-developer` answered:

   > Not fixed. A single pass over the subscriptions with a set of module ids would need a new method on the event bus, which no failing test requires. If you want it, write the test for the new method first.

### Round 2 (code review, verdict: approve)

1. Nit, still open (the round 1 nit, repeated):

   > `D:\Projects\ork\.claude\worktrees\issue-17-rollback-subscriptions\packages\kernel\src\kernel\kernel.ts:86-94` (call at line 112) — complexity, unchanged from round 1. `unsubscribeUnstartedModuleHandlers` calls `eventBus.unsubscribeModuleHandlers` once for each module that was not started (U modules). Each call goes over all K keys and filters each key's subscription list (`event-bus.ts:125-129`, `removeSubscriptions` at 52-60). The cost is O(U·(K+S)) time, with S subscriptions in total, plus O(S) of new arrays per call. One pass with a set of module ids would cost O(M+K+S). This runs once per failed start, `stopModules` (line 81) already uses the same per-module pattern, and the fix would need a new event bus method. So it stays a nit.

## Repeated runs

- `logic-developer` run 2: to fix round 1 findings 1 and 2 (and the nit 3, which it left open with the answer above).
- `code-reviewer` run 2: full review after the round 1 fixes.

## Disagreements

None.

## Open at the end

- The complexity nit (round 1 finding 3, round 2 finding 1).
