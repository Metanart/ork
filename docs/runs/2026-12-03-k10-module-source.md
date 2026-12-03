# Run: K10, module source

- Unit of work: story K10 "Module source" of `docs/epics/kernel.md`
- Kind: Feature (label `feature`)
- Route: test-first (`test-writer`, then `logic-developer`)
- Specification: `docs/epics/kernel.md`, story K10 (no GitHub issue)
- Date: 2026-12-03
- Outcome: approved
- Agent runs: `test-writer` 1, `logic-developer` 1, `code-reviewer` 1
- Review rounds: 1 (code review)
- Findings by severity: blocker 0, should fix 0, nit 4
- Findings by check: TDD discipline 1, code simplicity 1, project rules (naming) 2
- Stops: none

## Findings

### Round 1, code review (verdict: approve)

- Nit, `packages/kernel/src/kernel/kernel.ts:131`: "`return [...(await moduleSource())]` copies the list the source returns. No test needs this copy, and nothing outside can see its effect: `modules` is read once, by `createContextsByDefinition` right after, and never again (`stop` uses `contextsByDefinition`). This goes against the TDD rule \"Do not write implementation code unless a failing test requires it\". `return moduleSource()` would behave the same. The same kind of copy at line 35 (`[...options.modules]`) was already in `bf58e4d` (K9), so it is outside this unit."
  - Outcome: still open. Passed on to the caller as a nit.
- Nit, `packages/kernel/src/kernel/kernel.ts:36` and `:141-142`: "`let modules` is mutable shared state that exists only to pass the loaded list from `runStart` to `createContextsByDefinition`. Passing it as an argument would remove it: `contextsByDefinition = createContextsByDefinition(await loadModules())`. This is about simplicity."
  - Outcome: still open. Passed on to the caller as a nit.
- Nit, naming (`.claude/rules/naming.md`: "one thing has one name everywhere", "use that term in identifiers"): "The new glossary row (`.claude/rules/naming.md:37`) gives `modules` as the identifier for a module source. The code and tests name the module source `moduleSource` (`kernel.ts:34`, and the `vi.fn` variables in `kernel.test.ts`). In `kernel.ts:36`, `modules` now names a different thing: the list of module definitions that was loaded. Listing `moduleSource` in the glossary row, or renaming the local `modules` to `definitions`, would make the names consistent."
  - Outcome: still open. Passed on to the caller as a nit.
- Nit, `packages/kernel/src/kernel/kernel.ts:126`: "`loadModules` uses a verb that is not in the verb table. The glossary also lists \"loading\" among the names not to use for resolution, and this function sits next to resolution. A name such as `getModules` would avoid that."
  - Outcome: still open. Passed on to the caller as a nit.

## Repeated runs

None.

## Disagreements

None. `logic-developer` reported: "**Tests believed wrong:** none."

`test-writer` reported one behavior test passing without a red phase: "\"starts the modules of a static list and keeps the order in which they were passed in when they do not depend on each other\" (shell, users, audit). **Passes without a red phase**: the existing K9 code (`createKernel` with `resolveModuleOrder`) already does this." It also reported: "**All type tests pass without a red phase.** They would fail to compile before the contract existed."

`test-writer` reported points to decide:

- "**Field name.** The naming rule says one entity has one name everywhere, so a field holding a `TModuleSource` would be `moduleSource`. I kept `modules` because K9 says \"K10 replaces it with a module source\" and a rename would touch about 90 existing `createKernel` calls. Please confirm or rename."
- "**When the source is called.** The spec does not say the source is called at start rather than at creation, or that a pending source blocks a second start (tests 2–4, 10, 11, 17, 18). I derived both from the kernel rules"
- "**Synchronous throw and wrapping.** Treating a synchronous throw as a source failure (13), and wrapping a KernelError from the source (15), are my reading of \"the source failed to return the module list\". The spec does not say either."

`logic-developer` reported: "The turbo logs show paths under `.claude\worktrees\issue-17-rollback-subscriptions` for `browser-testing` and `design-system`. This is probably a workspace link or cache replay from another worktree and is unrelated to this work, but it is worth a look before the PR."

## Open at the end

- The four nits of round 1 (see above).
- The points to decide that `test-writer` reported (see above).
