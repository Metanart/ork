# Run: issue #21, the browser run of the kernel tests fails to connect in CI

## Header

- **Unit of work:** the fix of issue #21, "The browser run of the kernel tests fails to connect in CI from time to time".
- **Kind:** Bug (label `bug`).
- **Route:** test-first, after `bug-investigator` (the issue did not state the cause).
- **Specification:** GitHub issue `Metanart/ork#21`.
- **Branch:** `fix/issue-21-browser-run-connection`.
- **Date:** 2026-12-03.
- **Outcome:** approved.
- **Agent runs:** `bug-investigator` 1, `test-writer` 1, `logic-developer` 1, `code-reviewer` 1.
- **Review rounds:** 1 (`code-reviewer`). No critique and no security review were asked for.
- **Findings by severity:** blocker 0, should fix 0, nit 4, open item outside the diff 1.
- **Findings by check:** project rules 1 (nit 4), code quality / edge cases 3 (nits 1-3), specification 1 (open item).
- **Stops:** none.

## Cause, as reported by bug-investigator

> `packages/kernel/src/test-runtime/test-runtime.test.ts:45-58` (`collectKernelTestRuns`) calls `createVitest` on the repository root with `coverage: { enabled: false }`, 5 times, while the outer `vitest run --coverage` is running. Each of these nested instances deletes the outer browser server's optimized dependency directory

> **The nested instance starts a listening browser server.** `packages/kernel/vitest.browser.config.ts:9` sets `api: { host: '127.0.0.1' }`.

> **Corrections to the issue:** Run `47144249721` was **cancelled**: the job stopped at "Install Playwright Chromium" and `Test` was skipped. It is not this failure.

### Questions the investigator left open

> 1. Why was `api: { host: '127.0.0.1' }` added in `f977454`? Is it needed on Linux CI, for example because `localhost` resolves to IPv6 there? The commit and docs do not say. Without it the project passes locally on Windows; Linux is not checked.
> 2. Does the K16 check have to build a real Vitest instance in the same run? Or may it get the same facts in a way that touches no shared cache: an isolated `cacheDir`, a child process, or reading the resolved projects some other way?
> 3. Should "the check launches no browser" be a completion criterion? Today each nested instance prewarms Chromium even without `api`.
> 4. Should the cleanup of the stale `deps_temp_*` directories already on developer machines be part of this task or left alone?

## Review round 1 (`code-reviewer`): approve

### Open item

> **Open item (outside the diff, a completion criterion of #21):** the issue has no comments. Its criterion "The cause is found and written in this issue" is not met yet, and neither is the bug-investigator's "with the corrected list of runs". This has to happen before the issue can close. It is not a defect in the changes.

What became of it: still open. Writing to GitHub is outside this run.

### Nits

> 1. `test-runtime.test.ts:94-97, 176-194`: tests 1 and 2 depend on a Vitest/Vite internal, the cache layout `node_modules/.vite/vitest/<sha1(project name)>/deps`.
>    - If a future Vitest moves that directory, the seeded `_metadata.json` sits where nobody looks and both tests pass without checking anything.
>    - Test 3 (the listening check, lines 196-202) is the stronger guard against a regression, so this is a robustness note only.

What became of it: still open (nit, not blocking).

> 2. `test-runtime.test.ts:196-197`: test 3 runs a nested instance on the real `repositoryRoot`, not on the temp copy.
>    - While red, it is one more instance that deletes the outer `deps`, which is the flake the bug-investigator warned about.
>    - It is harmless once green. Running it on the copy would have avoided that.

What became of it: still open (nit, not blocking).

> 3. `test-runtime.test.ts:75-81`: while red, the cleanup leaks temp directories.
>    - Vite's optimizer keeps writing `deps_temp_*` after `vitest.close()`, after `onTestFinished` has already removed things.
>    - My red run left 2 `%TEMP%\ork-kernel-test-projects-*` directories, which I removed.
>    - The earlier red run left 2 more: `%TEMP%\ork-kernel-test-projects-Q6VrWC` and `%TEMP%\ork-kernel-test-projects-y7rDjT`, from 16:39. They are still there because I did not create them.
>    - Green runs leave nothing behind.

What became of it: still open (nit, not blocking).

> 4. `test-runtime.test.ts:175`, naming:
>    - `describe('collectKernelTestRuns')` names a helper local to the test file, not a unit. The rule in `testing.md` is that `describe` names the unit or function under test. What changed is the `kernel-browser` project configuration.
>    - `createRepositoryCopy` and `resolve…Directory` stretch the verb meanings in `naming.md` (`create` "changes nothing else"; `resolve` validates).

What became of it: still open (nit, not blocking).

## Repeated runs

None.

## Disagreements

None. `logic-developer`: "No test looks wrong to me."

## Open at the end

- The cause and the corrected list of runs are not written into issue #21.
- `logic-developer`: "Linux CI is not verified: I could only run this on Windows." `code-reviewer`: "Linux CI was not verified here. After the change, the outer browser server uses the Vitest/Vite default host (`localhost`). That is the usual default, but it is unchecked on Linux; this is the investigator's open question 1."
- `code-reviewer`: "Not done: the investigator's question 3. Each nested instance still prewarms Chromium (index.6pLw0FLK.js:1878-1887). #21 does not require this, so it is not a finding."
- Investigator question 4 (stale `deps_temp_*` directories on developer machines): not addressed.
- Nits 1-4 of review round 1.
