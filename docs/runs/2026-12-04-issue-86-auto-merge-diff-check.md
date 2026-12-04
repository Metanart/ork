# Run: issue #86, check in CI the diff conditions of `delivery:auto-merge`

- Unit of work: the whole of GitHub issue #86 of `Metanart/ork`, "Check in CI the diff conditions of `delivery:auto-merge`", a sub-issue of epic #84
- Kind: technical task (label `kind:tech`)
- Route: test-first (`test-writer`, then `logic-developer`); the specification gives test scenarios
- Specification: GitHub issue #86 of `Metanart/ork`
- Date: 2026-12-04
- Outcome: blocked, a contradiction in the specification reported by `test-writer`
- Issue labels: `kind:tech`, `size:m`, `risk:medium`, `area:tooling`, `concern:security`, `delivery:pr-review`, `agent:working`; no `owner:approved`; delivered on the owner's direct instruction, as the caller stated in the task
- Profile: `standard` (from `size:m` and `risk:medium`), with the security review added by `concern:security`; 3 review rounds; every agent with the model and the effort its definition gives
- Raises during the delivery: none
- Agent runs: `test-writer` 1
- Review rounds: 0
- Findings by severity: none (no review ran)
- Findings by check: none
- Stops: after the red phase. `test-writer` reported a contradiction in the specification and settled it in its tests. The delivery stopped before `logic-developer`. No snapshot was staged and nothing was committed.

## Stop

`test-writer` reported:

> **Modified tests.** Read literally, condition 1 ("touches only new test files and documentation") would also report a modified test under `not-tests-or-docs`. The run #30 scenario lists the modified index tests only under `existing-test-changed`, so my tests require that a test file, new or not, never gives `not-tests-or-docs`. I treated this as a contradiction in wording and followed the scenario.

It also reported these points that the specification leaves open:

> **Renamed tests.** The spec does not say which path to name. My tests require the previous path.

> **Not specified, not tested:** both `delivery:auto-merge` and a more restrictive label on one pull request; git status `C` and `T`; quoted paths; a missing `PR_LABELS`; `CLAUDE.md` in a subdirectory; `test/` directories outside `packages/`.

> **No typecheck for `scripts/`.** `pnpm typecheck` covers only packages. The test file (TypeScript) imports an untyped `.mjs`, and no tsconfig checks it.

> **The workflow YAML** cannot be run by Vitest. Its triggers (opened, reopened, synchronize, labeled, unlabeled), the use of `pull_request` and not `pull_request_target`, the absence of secrets, and the fact that it runs the command were not tested; review has to check them.

## Findings and challenges

None: no review and no critique ran.

## Repeated runs

None.

## Disagreements

None.

## Open at the end

- The meaning of condition 1 for a modified, renamed or deleted existing test file: whether it also gives `not-tests-or-docs`, or only `existing-test-changed`. For the owner, through an edit of issue #86.
- Which path a renamed existing test is named by. For the owner.
- The cases the specification does not cover, listed above. For the owner.
- The uncommitted red-phase work of `test-writer`: `scripts/check-auto-merge.mjs`, `scripts/check-auto-merge.test.ts`, `scripts/vitest.config.ts`, and changes to `vitest.config.ts` and `turbo.json`.

# Run 2: issue #86, after the owner's edit of the specification

- Unit of work: the whole of GitHub issue #86 of `Metanart/ork`, "Check in CI the diff conditions of `delivery:auto-merge`", a sub-issue of epic #84
- Kind: technical task (label `kind:tech`)
- Route: test-first (`test-writer`, then `logic-developer`); the specification gives test scenarios
- Specification: GitHub issue #86 of `Metanart/ork`, as edited after run 1 (comment of 2026-12-04T02:19:31Z)
- Date: 2026-12-04
- Outcome: review limit reached. The code review approved in round 3; the answer of `code-reviewer` to a challenge of `critic` changed the verdict to changes requested, and no review round was left. Nothing was committed.
- Issue labels: `kind:tech`, `size:m`, `risk:medium`, `area:tooling`, `concern:security`, `delivery:pr-review`, `owner:approved`, `agent:working`; delivered also on the owner's direct instruction, as the caller stated in the task
- Profile: `standard` (from `size:m` and `risk:medium`), with the security review added by `concern:security`; 3 review rounds; every agent with the model and the effort its definition gives
- Raises during the delivery: none. The diff touches `.github/workflows/auto-merge-check.yml`, `scripts/**`, `turbo.json` and `vitest.config.ts`, all under `area:tooling`; the run record is left out of the comparison.
- Agent runs: `test-writer` 2, `logic-developer` 3, `code-reviewer` 4 (3 reviews and 1 answer to challenges), `critic` 1, `security-reviewer` 0
- Review rounds: code review 3 of 3; critique 1; security review not run
- Findings by severity, as reported in each round: should-fix 3 (round 1: 1, round 2: 1 repeated, challenge answer: 1), nit 7 (round 1: 3, round 2: 1 repeated, round 3: 2 of which 1 repeated, challenge answer: 1); challenges 3
- Findings by check: code review 10 (the challenge answer included), critique 3 challenges
- Stops: after the answer of `code-reviewer` to the challenges of `critic`, at the review limit. Challenge 3 was not sent to `test-writer`, because changed work could not be reviewed again within the limit. The security review did not run.

## Findings and challenges

### Code review, round 1 (changes requested)

> 1. **Logic that no test requires.** This breaks the CLAUDE.md TDD rule "Do not write implementation code unless a failing test requires it" (check item 2, "no code exists that no test requires"). If any of these lines were removed or changed, the whole suite would still pass:
>    - `D:\Projects\ork\.claude\worktrees\auto-merge-check-86-f2acba\scripts\check-auto-merge.mjs:43-45`: the rename branch also checks the new path (`touchedPaths = [namedPath, changedFile.path]`). The only renamed non-test in the tests is `src/a/a.ts` → `src/b/b.ts`, and that fails on its old path anyway. No test renames a document to a non-document, for example `docs/a.md` → `CLAUDE.md` or `packages/kernel/README.md` → `packages/kernel/src/x.ts`. The behavior is correct and matters for security: without it, a doc-to-instructions rename would pass. Nothing pins it.
>    - `scripts/check-auto-merge.mjs:91-93`: the unknown git status throws (fail-closed). Untested.
>    - `scripts/check-auto-merge.mjs:119-122`: the `PR_LABELS` validation and the `?? '[]'` default. Every CLI test sets a valid `PR_LABELS`.
>    - `scripts/check-auto-merge.mjs:134-136`: the usage error when the SHAs are missing. Untested.
>    - Fix: add tests for these paths (best for the rename new-path check) rather than delete them. The fail-closed paths are worth keeping.

Should fix. The rename part was fixed by `test-writer` (run 2) with tests; the other three parts were left by `test-writer` as not specified and by `logic-developer` (run 2) as needing a test first; they were repeated in round 2.

> 2. **The copied-test CLI test does not show the script a `C`.** At `scripts/check-auto-merge.test.ts:515-534` ("exits with success for a test file copied to a new test path"), the precondition asserts a `C` using `git diff --find-copies-harder`. The script runs `--find-renames --find-copies` without "harder", and the copy source `a/a.test.ts` is unmodified, so the script gets `A b/b.test.ts`. [...]

Nit. Fixed by `test-writer` (run 2): the test was replaced.

> 3. **Quadratic grouping.** `scripts/check-auto-merge.mjs:65` copies the array on every violation (`[...(filesByCode.get(code) ?? []), file]`), so grouping is O(n²) in the number of violating files. Pushing onto the existing array makes it O(n). Diffs are small in practice.

Nit. Fixed by `logic-developer` (run 2).

> 4. **Hardcoded package root.** `scripts/check-auto-merge.mjs:11` (`/^packages\/[^/]+\/test\//`) hardcodes today's workspace glob. The spec defines package roots "as `pnpm-workspace.yaml` lists the packages (today `packages/*`)". It is correct today but will drift silently if the workspace adds `modules/*` or `apps/*`. Reading the YAML would need a parser in a script that runs without install, so pinning the value is defensible.

Nit. Not sent for fixing; repeated in rounds 2 and 3; open.

### Code review, round 2 (changes requested)

> **1. Logic that no test requires. Repeats round 1 finding 1; now partly resolved.** [...] Three of the four paths are still untested:
>
> - **Unknown git status**, `scripts/check-auto-merge.mjs:97-99` [...]
> - **`PR_LABELS` handling**, `scripts/check-auto-merge.mjs:125-128`: both the `?? '[]'` default and the "JSON array of strings" check. [...] The default fails open [...]
> - **Usage guard for missing SHAs**, `scripts/check-auto-merge.mjs:140-142`. [...]
>
> How to fix: for each path, either add a test [...] or delete the code. Deleting needs no test and keeps the check failing closed in every case above. Whether a missing `PR_LABELS` must fail is a gap in the specification, so the owner should decide it. Without the default, it fails.

Should fix, repeated. Fixed by `logic-developer` (run 3) by deleting the three paths; confirmed resolved in round 3.

> **2. Package root is hardcoded. Repeats round 1 nit 4.**

Nit, repeated; open.

### Code review, round 3 (approve)

> **Nit 1. Package root is hardcoded. Repeats round 2 nit 2 and round 1 nit 4.** `scripts/check-auto-merge.mjs:11`

Open.

> **Nit 2. Two small parts of the code have no test that needs them (new).**
>
> - `scripts/check-auto-merge.mjs:82`: the `index < tokens.length` part of the loop condition never decides anything. [...]
> - `scripts/check-auto-merge.mjs:114`: `maxBuffer: 1024 * 1024 * 256` is a configuration value that no test exercises. Without it, a very large diff fails closed (ENOBUFS).
> - Both are harmless. I flag them only because round 2 applied the same rule.

Open.

### Critique (challenged)

> ### Challenge 1 (weightiest): nothing tests the workflow scenario, but the review counts it as covered
>
> [...] the specification asks that "The workflow fails when the check fails and passes when the check passes". Tests 473-510 start the script directly with a `PR_LABELS` and SHAs they build themselves. Nothing runs the YAML. [...] some wiring mistakes fail open, and nobody would see them. For example, `toJSON(github.event.pull_request.labels)` gives an array of objects. `labels.includes('delivery:auto-merge')` is then false and the check passes on every pull request. [...]
>
> - **Who answers:** `code-reviewer`.

Answered by `code-reviewer`: "It holds. My row "Workflow exit codes | 473-510" overstated the coverage." It changed the verdict to changes requested (see below). Open.

> ### Challenge 2: the pull request being checked supplies the checker
>
> [...] On `pull_request`, the workflow file and `scripts/check-auto-merge.mjs` both come from the pull request itself. A pull request labelled `delivery:auto-merge` that changes the script, for example so that it ends with exit 0, or changes the workflow, is judged by its own version and passes. [...]
>
> - **Who answers:** `code-reviewer`. The owner decides whether it is in scope.

Answered by `code-reviewer`: "It holds as a fact. It is not a deviation from the specification. No finding; the owner decides." Open for the owner.

> ### Challenge 3: no test needs the `<headSha>` argument
>
> - **Concerns:** `scripts/check-auto-merge.mjs:111` and the CLI tests in `scripts/check-auto-merge.test.ts:472-665`.
>   [...] I copied the script into `C:\Users\ilyak\AppData\Local\Temp\claude\s\225836719820\scratchpad\challenge-head` and changed `${baseSha}...${headSha}` to `${baseSha}...HEAD`. All 49 tests still pass. [...]
> - **Who answers:** `test-writer`.

Not sent: the delivery stopped at the review limit before it. Open.

### Answer of `code-reviewer` to the challenges (changes requested)

> **Should fix: the workflow scenario has no test, and the first completion criterion is not met for it.**
>
> - Where: `D:\Projects\ork\.claude\worktrees\auto-merge-check-86-f2acba\.github\workflows\auto-merge-check.yml:30-35`.
> - Rule: issue #86 asks for "Every scenario is covered by a test written first", and one scenario is "The workflow fails when the check fails and passes when the check passes."
> - Nothing in the code is shown to be wrong. The gap is in how it was verified.
> - How to resolve it, either way:
>   - **A real run that fails.** [...] This PR's own diff would do, since it changes `scripts/` and `.github/`. Adding the label raises the delivery level, so under `CLAUDE.md` it would remove `owner:approved`. That is the owner's call.
>   - **Or the owner explicitly accepts review-only coverage** for the YAML wiring.

Open; no review round left.

> **Nit, optional hardening.** `scripts/check-auto-merge.mjs:119-121` (`readLabels`) does not check the shape of `PR_LABELS`. Rejecting anything other than an array of strings with a non-zero exit would make this wiring mistake fail closed, and it could be written test-first. The specification does not require it.

Open.

## Repeated runs

- `test-writer` run 1: the repeated run after the edit of the specification, to bring the tests of run 1 in line with it. All 41 tests failed for the expected reason.
- `test-writer` run 2: round 1 finding 1 and nit 2 of the code review.
- `logic-developer` run 2: to catch up after `test-writer` run 2, with round 1 finding 1 and nit 3.
- `logic-developer` run 3: round 2 finding 1.
- `code-reviewer` runs 2 and 3: reviews after fixes. Run 4: the answer to challenges 1 and 2 of `critic`, not a review.

## Disagreements

- On the untested paths of round 1 finding 1, `test-writer` reported: "The specification does not say what any of them must do", and `logic-developer` (run 2): "The other three should-fix points are not fixed, because they need a test first and the specification does not define them." The reviewer (round 2) answered: "either add a test [...] or delete the code"; `logic-developer` (run 3) deleted them.
- `critic` challenged the round 3 approval; `code-reviewer` accepted challenge 1 and changed its verdict.

## Open at the end

- Should fix: the workflow scenario has no test (`.github/workflows/auto-merge-check.yml:30-35`). For the owner: a real failing run on GitHub, or acceptance of review-only coverage.
- Challenge 2: the pull request supplies its own checker. For the owner.
- Challenge 3: no test needs `<headSha>`. Not answered.
- Not specified: what a missing or malformed `PR_LABELS`, missing SHAs or an unknown git status must do; the code now exits non-zero for each of them except a malformed `PR_LABELS` that holds no `delivery:auto-merge` string (for example an array of objects), which passes.
- Nits: hardcoded package root (`scripts/check-auto-merge.mjs:11`); loop condition and `maxBuffer` with no test (`:82`, `:114`); no shape check of `PR_LABELS` (`:119-121`).
- The security review did not run.
- Uncommitted work: staged, the state after `test-writer` run 2; unstaged, the changes of `logic-developer` runs 2 and 3 to `scripts/check-auto-merge.mjs`; untracked, this record.

## After the second run

- The owner answered the three questions of the second run, and #86 was edited: the wiring of the workflow is left to review, judging a pull request by its own checker is accepted, and broken input fails with `invalid-input`.
- A third run of `delivery-manager` started. The owner stopped it, because each run repeated the whole pipeline. It wrote no record.
- The parent session finished the unit of work by hand:
  - it checked the code and the tests against every scenario of #86;
  - it added the one missing test, "passes a pull request with no labels whatever the diff";
  - it ran `pnpm test` (1274 tests), `pnpm typecheck`, `pnpm build`, `pnpm lint` and Prettier.
- No security review and no further code review ran on the final state.
- Still open: critique challenge 3, that no test needs `<headSha>`, and the nits at `scripts/check-auto-merge.mjs` (the hardcoded `packages/` root, the loop condition and `maxBuffer` that no test needs, and the shape check of `PR_LABELS`).
