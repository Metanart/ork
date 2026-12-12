# Run: issue #59, add the `modules/` folder and the package `@metanart/database-module`

- Unit of work: the whole of GitHub issue #59 of `Metanart/ork`, "Add the `modules/` folder and the package `@metanart/database-module`", a sub-issue of epic #55
- Kind: Infrastructure (label `kind:infrastructure`)
- Route: infrastructure (`infra-developer`)
- Specification: GitHub issue #59 of `Metanart/ork` with its comments, with epic #55 and issue #56 for context
- Date: 2026-12-04
- Outcome: approved
- Labels: `kind:infrastructure`, `size:m`, `risk:medium`, `area:tooling`, `area:modules`, `delivery:pr-review`, `owner:approved`, `agent:working`. `owner:approved` was added by the owner at 18:52:37Z, after the last edit of the issue body (18:52:22Z) and the comment that records the change of the specification (18:52:24Z).
- Profile: `standard` (`size:m` and `risk:medium`, no area or concern that raises it): no step before the work, the critique after the code review, 3 review rounds
- Raises: none. The diff of the unit touches `modules/**` (`area:modules`), the root files `pnpm-workspace.yaml`, `tsconfig.json`, `turbo.json`, `vitest.config.ts` and `pnpm-lock.yaml` and `packages/eslint-config/**` (`area:tooling`), and `.changeset/` and `docs/runs/` (no area); it calls for no stricter size, risk or concern.
- Base of the unit: the branch is stacked on pull request #97 (issue #56), which was open and not merged. It starts from commit `853151684d3cd1f79ea893684d635fa772ff7c2f`, the tip of that pull request, and the diff of the unit is everything after that commit. The files of #56 in the diff against `origin/main` (`packages/database/**`, `area:database`) are not part of this unit.
- Models and efforts: `infra-developer` sonnet, effort high; `code-reviewer` opus, effort high; `critic` opus, effort high; each as its definition gives
- Agent runs: `infra-developer` 3, `code-reviewer` 4 (3 reviews and 1 answer to the critique), `critic` 1
- Review rounds: 3 of 3 (code review)
- Findings by severity: blocker 0, should fix 3, nit 5; challenges of the critic 2
- Findings by check: code review round 1: should fix 3, nit 3; code review round 2: should fix 1 (carried over, deferred), nit 2 (both carried over); code review round 3: should fix 1 (carried over, deferred), nit 3 (1 carried over, 2 new); critique: challenge 2
- Stops: none. The session was interrupted once by a usage limit while the critique ran and continued as the same run; the critique had completed and ran once.
- Architectural review: did not run; the profile does not have it and the request did not ask for it

## Findings

### Round 1, code review (verdict: changes requested)

1. Should fix. Fixed by `infra-developer` in its second run, which added `.changeset/eslint-config-modules-folder.md`.

   > **`packages\eslint-config\importConfig.mjs:10`: a published package changes without a changeset.**
   >
   > - `@metanart/eslint-config` is published. It is not `private`, `files: ["*.mjs"]` ships `importConfig.mjs`, and it has a CHANGELOG at 0.1.0.
   > - The only new changeset is `.changeset/database-module-first-release.md`, which names only `@metanart/database-module`.
   > - Earlier edits of this file always came with a changeset for `@metanart/eslint-config` (commits fd32db4 and 46510d5, `.changeset/fail-lint-on-import-cycles.md`).
   > - Issue #85 says the PR templates require "a changeset for every affected package". It also says the CI check passes whenever at least one changeset exists, so CI will not catch this.
   > - Fix: add a patch changeset for `@metanart/eslint-config`.
   > - For context, the edit itself is not required by any gate today. With it reverted, `eslint modules` still passed, even with a static `import ... from '@metanart/kernel'` and no `dist`. It is justified as parity with `packages/*`.

2. Should fix. Not sent for a fix, still open as a follow-up outside the unit: the infrastructure route keeps the behavior of code and writes no test first, and the script holds logic and has tests. Of the two ways the finding names, it is tracked as a follow-up. Rounds 2 and 3 carried it as deferred and approved.

   > **`scripts\check-auto-merge.mjs:12`: the change breaks the contract of #86.**
   >
   > - `PACKAGE_TEST_DIRECTORY_PATTERN = /^packages\/[^/]+\/test\//` is hard-coded.
   > - #86 defines test files as "every file under the `test/` directory at the root of a workspace package, as `pnpm-workspace.yaml` lists the packages (today `packages/*`)".
   > - This change adds `modules/*` to `pnpm-workspace.yaml` (`pnpm-workspace.yaml:3`). From now on, a new file such as `modules/database/test/fixtures/x.ts` counts as `not-tests-or-docs`.
   > - The error is on the safe side: such a PR drops to `delivery:pr-review`. It is still a spec'd contract that this change makes wrong.
   > - The script is outside #59's literal scope, so it can be fixed here or tracked as a follow-up.

3. Should fix. Fixed by `infra-developer` in its second run, which added the threshold for `modules/database/src/**` to `vitest.config.ts`.

   > **`vitest.config.ts:15-24`: no coverage threshold for `modules/database/src/**`.**
   >
   > - Epic #55's definition of done requires "a coverage threshold of 90% of lines and branches for both packages".
   > - #56, the matching unit for `packages/database`, added its threshold. #59 asks that `modules/*` be added "to its coverage … so that … `pnpm test` … cover it like `packages/*`".
   > - None of #57, #58, #60 or #61 mentions coverage or a threshold, so as things stand no unit adds it.
   > - The change only adds `modules/*/src/**/*.ts` to `coverage.include`.
   > - If the owner means #60 to add it, this becomes a note.

4. Nit. Open; carried in rounds 2 and 3.

   > **`modules\database\vitest.config.ts:5-14` and `modules\database\tsconfig.json:8-11`: the source mapping lives in each module, not in the root setup.**
   >
   > - The scope says "whatever the root setup needs". Instead, each module hard-codes the source paths of its workspace dependencies twice: Vite `resolve.alias` and TS `paths`.
   > - Every future module must repeat and maintain both lists.
   > - It works and meets the verification. This is a design remark only.

5. Nit. Open.

   > **Same files: module tests count toward the coverage of the source packages.**
   >
   > - Because tests resolve `@metanart/kernel` and `@metanart/database` to their sources, a module's tests now add to the coverage of `packages/kernel/src` and `packages/database/src`.
   > - Those packages' 90% thresholds can be partly met by tests of other packages.
   > - No effect today: `packages/database/src` is `export {}`.

6. Nit. Carried in round 2; withdrawn by `code-reviewer` in its answer to the critique after `infra-developer` added the second test ("My round-2 nit is withdrawn, because the gap it described is closed").

   > **`modules\database\test\integration\smoke.test.ts:5-9`: weak and dynamic imports.**
   >
   > - It uses dynamic `await import(...)` where static imports would do.
   > - `expect(database).toBeTypeOf('object')` is true for any module namespace.
   > - It is enough for a smoke test while `@metanart/database` exports nothing.

### Round 2, code review (verdict: approve)

1. Should fix, deferred. Finding 2 of round 1, carried over. Open. "Recommendation: open an issue for it rather than relying only on a line in the PR description, because #86 is a written contract that this change makes wrong."
2. Nit. Finding 6 of round 1, restated: "`modules\database\test\integration\smoke.test.ts:9`: `expect(database).toBeTypeOf('object')` always passes, because a module namespace is always an object. Only the `import()` itself proves anything. The test does not show that a change in `packages/database/src` reaches the module; that holds only because of the alias, which I confirmed by hand (see Verification). It is acceptable while `@metanart/database` exports nothing." Withdrawn later, see above.
3. Nit. Finding 4 of round 1, restated: "the mapping from each workspace package to its sources is written twice per module, as TS `paths` and as a Vite alias. Every new module, and every new workspace dependency, has to update both. This is a matter of taste." Open.

### Critique (verdict: challenged)

1. Challenge to `infra-developer` and `code-reviewer`. Led to a change: `infra-developer` added a second test to `modules/database/test/integration/smoke.test.ts` that fails when an import resolves to `dist`. `code-reviewer` answered that the challenge "was right about the version I approved" and kept its verdict after it changed the alias in several ways and saw the new test fail each time.

   > **The smoke test passes whenever `dist` exists, and CI always builds before it tests (weightiest)**
   >
   > - Scope item 3 of #59 is the point of this unit: tests must resolve workspace packages without a build, and a change in `packages/database/src` must be seen. Only the alias delivers that.
   > - Neither assertion depends on where the import resolved. Both pass against a stale or current `dist` just as well as against sources.
   > - CI runs `pnpm run build` before `pnpm run test`, so the tests in CI always run with `dist` present.
   > - So if the alias is removed, mistyped, or no longer matches a package's entry file, CI stays green.
   > - The cost of that mistake: on a machine with an old `dist`, module tests quietly run against stale code. This is the failure check 2 of the specification is about. On a fresh clone they fail. Nothing automated would notice either case.
   >
   > Evidence: "I ran the smoke test with a scratch config that has no alias: `vitest run --config <scratchpad>/vitest.noalias.mjs` from `modules/database`. Result: 1 file passed, 1 test passed."

2. Challenge to `infra-developer`, then `code-reviewer`. Answered with evidence, no change. `infra-developer`: with the edit, `npx eslint --no-cache modules/database packages/database/src` on a temporary cycle across the module and the package reports "`packages/database/src/index.ts 1:1 error Dependency cycle detected import/no-cycle`"; without the edit, "0 errors, 0 warnings, no cycle reported". `code-reviewer`: a probe that imports `createKernel` from `'@metanart/kernel'` and from its source path gives 2 `import/no-duplicates` errors with the edit and none without; "Without it, `@metanart/kernel` resolves from `modules/*` to `packages/kernel/dist/index.d.ts`. With it, it resolves to `packages/kernel/src/index.ts` through the module's `paths`." It corrected the side effect the critic named: "Without the edit the resolved path is the real path `packages/kernel/dist/index.d.ts`, not a path under `node_modules`, so `ignoreExternal` did not treat it as external before either."

   > **The change to the published `@metanart/eslint-config`, and its patch release, has no effect anyone has observed**
   >
   > - The edit was justified as "Without it the import rules cannot resolve imports inside modules". `importConfig` enables only three resolver-based rules: `import/no-duplicates`, `import/newline-after-import` and `import/no-cycle`. `import/no-unresolved` is off, so a failed resolution reports nothing.
   > - infra-developer's lint probe (`bad.ts`) and code-reviewer's lint probe (stdin) both ran with the edit in place. Neither compared the result without it.
   > - Round 1 of the review asked for a changeset for the edit. It did not ask what the edit changes.
   > - There is one real side effect nobody examined. `@metanart/*` imports from `modules/*` now resolve through `paths` to `packages/*/src` instead of `node_modules`. They are therefore no longer "external" to `import/no-cycle` (`ignoreExternal: true`), so that rule now walks into package sources.
   >
   > Evidence: "I ran `eslint --no-cache` on `modules/database` twice: with the worktree config, and with a scratch config identical except that `import/resolver.typescript.project` is `['./packages/*/tsconfig.json']`. Both runs gave 0 errors and 0 warnings on all 3 files."

The critic raised no challenge on the coverage threshold: "In `coverage/coverage-final.json`, `modules/database/src/index.ts` has 0 statements and 0 branches, so the threshold passes without measuring anything. Both agents already say so, and the glob has the same shape as the existing `packages/kernel/src/**` entry, so I raise no challenge. It can only be shown to fail once #60 adds code."

### Round 3, code review (verdict: approve)

1. Should fix, deferred. Finding 2 of round 1, carried over. Open. "It errs on the safe side: auto-merge gets refused, never wrongly allowed. I searched the open and closed issues and found no follow-up issue for it yet."
2. Nit. "`modules/database/test/integration/smoke.test.ts:7-13`: the first test adds almost nothing now. Line 12, `expect(database).toBeTypeOf('object')`, always passes. The second test (lines 15-21) already proves both imports resolve, because it checks they are the same objects as the source modules. The first test could be dropped or folded into the second." Open.
3. Nit. "`modules/database/test/integration/smoke.test.ts:3-4`: the test imports the sources of two other packages by relative path (`../../../../packages/kernel/src/index.js`). This is how the test proves resolution to sources, so it is defensible. But it brushes against `.claude/rules/typescript.md` (\"Never import another package's internal files\"), and it ties the test to the repository layout." Open.
4. Nit. Finding 4 of round 1, restated: "the mapping from each package to its sources is written three times. Every new module or workspace dependency has to update the TS `paths` and the Vite alias. This is a matter of taste." Open.

## Reports of the agent that did the work

`infra-developer` reported, under "Not verified locally", in its first run:

- "The CI run on a clean checkout (`PR Quality`). The \"fresh clone\" check was done in this worktree with no `dist`, not in a clone."
- "Publishing. The `Release` workflow was not run. `changeset version` was not run, so the `0.1.0` that the minor changeset should give is expected, not seen."
- "Stacking. This branch contains #56 (PR #97). If #97 is rebased or changed, the changesets and `pnpm-lock.yaml` may need to be rebased too."

On a choice the specification does not name: "The peer range `@metanart/kernel` `^0.1.1` is my choice, since the specification names no range. The kernel is at `0.1.1`. For a `0.x` version, caret means the same minor. Changesets may therefore bump the module's major whenever the kernel's minor goes up, until the kernel reaches `1.0`."

In its second run: "The 90% threshold for `modules/database/src/**` has nothing real to measure yet. `modules/database/src/index.ts` is only `export {}`, and it reports 0% in the table. The `packages/database` threshold has the same shape today and passes. I did not check that the threshold fails on uncovered code."

In its third run it reported a file it left outside the worktree: "Stray file I created by mistake: `D:\scratch_idx_backup`. It is outside the worktree. It is a copy of `packages/database/src/index.ts`, which contains only `export {}`. I tried to remove it, and the safety check refused."

## Repeated runs

- `infra-developer`, second run: the findings 1 and 3 of the first code review.
- `code-reviewer`, second run: the full review after that fix.
- `infra-developer`, third run: the two challenges of the critic.
- `code-reviewer`, third run: its part of the two challenges of the critic; an answer, not a review.
- `code-reviewer`, fourth run: the full review after the smoke test changed in answer to the critique.

## Disagreements

None.

## Open at the end

- The deferred finding about `scripts/check-auto-merge.mjs`: with `modules/*` in the workspace, a new file under `modules/<name>/test/` is not counted as a test file by the check of the `delivery:auto-merge` conditions. It is other work, done test-first, and has no issue yet.
- The nits of the code review: the source mapping written per module in `tsconfig.json` and `vitest.config.ts`; module tests counting toward the coverage of the source packages; the first smoke test that the second one makes redundant; the relative imports of the sources of other packages in the smoke test.
- The coverage threshold for `modules/database/src/**` passes without measuring anything until #60 adds code.
- The verification "on a fresh clone" was done in the worktree with every `dist` deleted, and with a guard that fails on any load from `dist`, not in a clone; the CI run of the pull request is the first run on a clean checkout.
- Publishing was not exercised: the first release needs the Version PR of the changesets workflow.
- The branch is stacked on pull request #97 and must be merged after it.
- The stray file `D:\scratch_idx_backup` outside the repository, left by `infra-developer`.
