# Run: K12, end-to-end scenario and public API (tests)

- Unit of work: the tests of story K12 "End-to-end scenario and public API" of `docs/epics/kernel.md`: everything under "Tests first" and the first item of "Work". `packages/kernel/README.md` is delivered by another run.
- Kind: Integration and e2e tests (label `e2e-tests`)
- Route: tests only (`test-writer`)
- Specification: `docs/epics/kernel.md`, story K12 (no GitHub issue)
- Date: 2026-12-03
- Outcome: approved
- Agent runs: `test-writer` 1, `code-reviewer` 1
- Review rounds: 1 (code review)
- Findings by severity: blocker 0, should fix 0, nit 2
- Findings by check: project rules (naming) 1, specification (browser run selection) 1
- Stops: none

## Findings

### Round 1, code review (verdict: approve)

- Nit 1, `packages/kernel/test/fixtures/scenario-modules.ts:6`: "names the contribution type of the menu extension point `IMenuItem`. The glossary in `.claude/rules/naming.md` says a contribution is not to be called \"item\", and \"item\" is on the list of words that are not names. The same contribution type in `src/index.test-d.ts` is called `IMenuContribution`. This is a nit because the spec itself says \"the others add items to it\", so it is a domain word of the scenario."
  - Outcome: still open. Passed on to the caller as a nit.
- Nit 2, `packages/kernel/vitest.browser.config.ts:7` and `packages/kernel/vitest.config.ts:6`: "Nothing pins that the end-to-end scenario runs in both Vitest projects. The scenario reaches the browser only through the new `include` entry in `packages/kernel/vitest.browser.config.ts:7`, and Node only through `packages/kernel/vitest.config.ts:6`. The K16 guards in `src/test-runtime/test-runtime.test.ts` check the selection only for the smoke test file, and `listKernelTestFiles` globs only `src/**/*.test.ts`. So if either `test/integration` entry were removed, no test would fail. Also, the Node guard \"keep running every kernel test outside the isomorphic selection in Node\" does not cover the new `test/integration` root. K16's goal says \"K12 only adds its scenario\", so a config-only inclusion meets the spec. This is a nit, not a defect."
  - Outcome: still open. Passed on to the caller as a nit.

Observed by `code-reviewer` outside this unit, not a finding: "The root `vitest.config.ts` sets the kernel coverage threshold to 70% lines and branches. The epic's TDD approach says 90%, and the Epic DoD asks that the threshold be met. Actual coverage is about 97–100%, and this change does not touch the config." `test-writer` reported the same.

## Repeated runs

None.

## Disagreements

None.

`test-writer` reported tests that pass without a red phase: "All 9 new tests, as expected on this tests-only route. Each one's ability to fail was shown with the mistakes above. No test failed against the existing behavior, so there are no bugs to report."

Points the agents settled, quoted from their reports:

- `test-writer`: "**The approved export list.** The story does not give the list. It is the exact export set of `packages/kernel/src/index.ts` at the branch base (258be58), which is what the approved and merged stories put there. ... **The caller should confirm this list.**"
- `test-writer`: "**Where the scenario lives.** `.claude/rules/testing.md` puts an integration test that stays inside one package in `test/integration`. The file is named after the scenario, and the `.isomorphic.test.ts` suffix is K16's selection for running in both projects. That is how \"uses the browser test setup from K16\" is met. The two vitest configs only included `src/**`, so I widened their `include`. The K16 test `test-runtime.test.ts` still lists only `src/**` files for its \"every non-isomorphic test runs in Node\" check. I did not change it, because it belongs to K16."
- `test-writer`: "**Dependencies of the four modules.** The access rules force them: users, billing and notifications each depend on `shell`, because they contribute to its menu; billing depends on `users`; notifications depends on `billing`, because it subscribes to billing's event. They are passed in a shuffled order so that order mistakes show."
- `test-writer`: "**One behavior per test.** The five steps of the scenario became 7 independent tests. Each one builds its own kernel through `createScenario` / `startScenario`."
- `test-writer`: "**How a test observes the result.** Tests use the host's `getService` (K11) on the modules' services: invoice desk, notification inbox, shell navigation. Modules themselves use only their module context."
- `test-writer`: "**Who reads the menu.** The owner `shell` reads it, through its own extension points. I did not add a separate test of the host's `readContributions`."
- `test-writer`: "**The event handler is synchronous.** My first version had an async handler with one microtask of delay, and it still passed when `publish` stopped waiting for handlers (`void Promise.all`). So that test would have suggested a check it does not make. Waiting for async handlers stays with the deferred-based tests in `event-bus.test.ts` and is not claimed by the scenario."
- `test-writer`: "**The export list includes types.** Issue #19 explicitly puts types in it. Type exports cannot be listed at run time, and TypeScript 7.0.2 has no stable compiler API (only `unstable/sync`). So the type test reads `src/index.ts` and parses `export [type] { … } from '…'` statements. It fails on any export form it cannot read, such as `export *` or `export const`. This test reads the entry point's text, which is less direct than checking behavior, so it needs your agreement."
- `test-writer`: "**The public API test is Node only.** It lives in `src/index.test.ts`, which covers only the entry point, and it uses `node:fs`."
- `test-writer`: "**Logger.** The scenario uses the default console logger, since no handler fails."
- `test-writer`: "**Naming.** I avoided \"message\", which the glossary lists as a synonym of \"event\": the inbox has `listNotifications`. \"user directory\", \"invoice desk\", \"inbox\" and \"navigation\" are domain names of the test modules, not kernel terms. I kept `IMenuItem` from the existing `kernel.test.ts` and the story's wording, \"add items to it\", although `item` is on the list of words that are not names."

## Open at the end

- Nit 1 and nit 2 of the code review.
- The confirmation of the approved export list and of the type export test that reads the text of `src/index.ts`, both asked of the caller by `test-writer`.
- `packages/kernel/README.md`, delivered by another run.
