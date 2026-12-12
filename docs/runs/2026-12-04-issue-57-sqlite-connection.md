# Run: issue #57, open the SQLite connection from settings

- Unit of work: the whole of GitHub issue #57 of `Metanart/ork`, "Open the SQLite connection from settings", a sub-issue of epic #55
- Kind: Feature (label `kind:feature`)
- Route: test-first (`test-writer`, then `logic-developer`)
- Specification: GitHub issue #57 of `Metanart/ork` with its comments, with epic #55 for context
- Date: 2026-12-04
- Outcome: review limit reached. Nothing was committed, pushed or opened as a pull request; the work is uncommitted in the worktree.
- Workspace: the worktree `.claude/worktrees/issue-57-sqlite-connection` on the branch `feat/issue-57-sqlite-connection`, prepared by the session that started the run. The branch is stacked: it starts from commit `8531516`, the tip of the open pull request #97 for issue #56, not from `origin/main`. The unit of work is everything after that commit.
- Labels: `kind:feature`, `size:m`, `risk:medium`, `area:database`, `delivery:pr-review`, `owner:approved`. `owner:approved` was added by the owner at 18:52:34Z, after the last edit of the issue body (00:56:14Z) and the comment that records the change of the specification (00:56:15Z).
- Profile: `standard` (`size:m` and `risk:medium`): no step before the work, the critique after the code review, 3 review rounds
- Raises: `area:claude` was added to the issue after the code review approved in round 3. Reason: the diff adds five glossary entries to `.claude/rules/naming.md`, which the labels did not name. The profile stays `standard`, no step was added. The diff also touches `packages/database/**` (`area:database`), and `.changeset/` and `docs/runs/` (no area).
- Models and efforts: as the definitions of the agents give. `test-writer` opus, effort high; `logic-developer` sonnet, effort high; `code-reviewer` opus, effort high; `critic` opus, effort high
- Agent runs: `test-writer` 4, `logic-developer` 3, `code-reviewer` 3 reviews and 1 answer to a challenge, `critic` 1
- Review rounds: 3 of 3 (code review)
- Findings by severity: blocker 0, should fix 7, nit 14
- Findings by check: code review round 1: should fix 4, nit 4; round 2: should fix 1, nit 5; round 3: nit 5, and after the answer to the critic should fix 2 with nit 1 absorbed into them; critique: 3 challenges
- Stops:
  - The first run of `test-writer` wrote nothing: a hook refused every write into the worktree while the session worked from the main checkout. Ended by entering the worktree with the session and running `test-writer` again.
  - The turn of the session ended with a usage-limit error while `logic-developer` handled the findings of round 1, as the session that started the run reported. Ended by continuing the same run; the report of `logic-developer` had arrived and its work was complete.
  - Review limit. The critique came after the approval of round 3; `code-reviewer` answered the challenges addressed to it by withdrawing the approval ("Verdict: changes requested"). Three reviews had run, so no further review could check a fix. The run ended here.
- Architectural review: did not run; the profile does not have it and the request did not ask for it

## Findings

### Round 1, code review (verdict: changes requested)

1. Should fix. "`packages/database/src/connection/connection.ts:30`: some invalid busy timeouts throw a raw error instead of `INVALID_SETTINGS`. The check only rejects non-numbers, non-finite values and negatives. better-sqlite3 13.2.0 also rejects non-integers and values above 2147483647 (`lib/database.js:47-48`). [...] `busyTimeout: 1.5` throws `TypeError: Expected the \"timeout\" option to be a positive integer`. `busyTimeout: 2 ** 31` throws `RangeError: Option \"timeout\" cannot be greater than 2147483647`. Neither is a `DatabaseError`." Fixed: tests by `test-writer`, code by `logic-developer`.
2. Should fix. "`connection.ts:38-42`: the database handle leaks when a pragma fails. If `database.pragma(...)` throws after `new Database(...)` has opened the file, the handle is never closed. Probe: a file of 200 `x` bytes gives `SqliteError: file is not a database` from the `journal_mode` pragma. The temporary directory then cannot be removed (`EPERM` on Windows), so the file stays open." Fixed: test by `test-writer`, code by `logic-developer`.
3. Should fix. "Glossary entries are missing (`.claude/rules/naming.md:20`: \"A new concept gets a glossary entry in the same change that introduces it\"). The change adds these concepts with no glossary entry: connection, connection settings (`IConnectionSettings`), busy timeout, dialect, and database error (`DatabaseError`, `TDatabaseErrorCode`). [...] The epic's Definition of Done also asks for a glossary entry for \"connection settings\". None of #56 or #58–#61 is assigned that work." Fixed by `logic-developer`.
4. Should fix. "No changeset for a change to a published package (decision 0018: \"A pull request that changes a published package carries a changeset\"). CI runs `changeset status --since=$BASE_SHA` (`.github/workflows/pr-quality.yml:51`). Right now the stacked base masks the gap: `.changeset/database-first-release.md` comes from #56 (HEAD 8531516). Once #97 merges and this PR's base moves to `main`, this PR adds no changeset of its own, so the check is likely to fail." Fixed by `logic-developer` (`.changeset/sqlite-connection.md`).
5. Nit. "`connection.ts:28` and `:30`: code that no test requires. `settings.busyTimeout !== undefined` (an explicit `undefined` busy timeout) has no test. `!Number.isFinite(busyTimeout)` (Infinity, NaN) has no test. [...] The `try/finally` in the `destroy` override (`:46-50`) is also stricter than any test needs." Fixed: tests by `test-writer`; the override was removed by `logic-developer`.
6. Nit. "`connection.ts:44-51`: overriding `destroy` covers only the root instance. [...] instances made from the root (`withSchema`, `withPlugin`, `withTables`, ...) keep the original `destroy`. Probe: `createConnection(...).withSchema('main').destroy()` on a connection that never ran a query left the file open (`EPERM` on removing the directory). Replacing a method on a third-party instance is fragile in itself." Fixed: test by `test-writer`, code by `logic-developer`.
7. Nit. "`packages/database/src/errors/errors.ts:22`: `isDatabaseError` uses `instanceof`. The epic says the error is \"like `KernelError`\". `KernelError` is recognized through a `Symbol.for` mark so that it works across package copies [...]. #57 does not require the mark." Open; `logic-developer`: "The spec and the tests do not require the `Symbol.for` mark that `KernelError` has, so this needs a test first."
8. Nit. "`connection.test.ts`, \"invalid settings\": \"no file is created\" is checked only for a negative busy timeout and another dialect, not for a missing or empty path. The spec lists all four cases with \"and no file is created\". For a missing or empty path there is no target file to look for, so only an unchanged working directory could show it. Related: a whitespace-only path (`'   '`) is accepted." The whitespace path was fixed (test by `test-writer`, code by `logic-developer`). The missing and empty path were answered by `test-writer`: "There is no target file to look for. The only signal is a listing of the working directory, which is shared with other test projects and with coverage output, so the test would be flaky." Accepted by `code-reviewer` in round 2: "I accept test-writer's reasoning."

### Round 2, code review (verdict: changes requested)

1. Should fix. "`packages/database/src/connection/connection.ts:64-67`: closing does not hold when the background open failed. `createConnection` starts Kysely's driver initialisation in the background and swallows its error with `.catch(() => undefined)`. When that open fails, Kysely's `RuntimeDriver.init` clears its init promise. `RuntimeDriver.destroy` then returns early without marking the driver destroyed. So `destroy()` does not close the connection, and the next query runs the factory again. [...] This breaks the spec scenario \"Closing the connection, then a query → the query is rejected\" on this path. [...] A related effect: `destroy()` called right after `createConnection` on a file that is not a database rejects with `SqliteError: file is not a database`." Fixed: three tests by `test-writer`, code by `logic-developer`.
2. Nit. "`connection.ts:56-67`: open errors are now deferred and raw. `createConnection` no longer throws when the file cannot be opened. The error appears on the first query as better-sqlite3 raised it. [...] The spec does not define this case, so it is a question for the owner (both agents raised it), not a spec violation." Open, for the owner.
3. Nit. "`connection.ts:64-67`: the eager open depends on Kysely internals. It works only because Kysely 0.29.9 calls the database factory synchronously." Partly reduced by `logic-developer`: "The file is now opened synchronously by our own code at creation [...]. The `execute` call that starts Kysely's initialisation still depends on Kysely creating its initialisation promise synchronously inside `execute`".
4. Nit. "`connection.ts:27`: the error message is slightly wrong. It says \"must be a non-empty string\", but the check now also rejects a path that is only whitespace." Fixed by `logic-developer`.
5. Nit. "`packages/database/test/fixtures/open-file.ts`: the Linux and macOS branches have never run. CI is `ubuntu-latest` [...], so the Linux branch (`/proc/self/fd`) runs for the first time in CI." Open.
6. Nit. "`packages/database/src/errors/errors.ts`: `isDatabaseError` still uses `instanceof`. This is carried over from round 1 and not required by #57." Open.

### Round 3, code review (verdict: approve, withdrawn after the critique)

1. Nit. "`packages/database/src/connection/connection.ts:59-77`: an open failure is reported late and as better-sqlite3's own error. [...] `createConnection` returns even when the file cannot be opened. [...] #57 does not define this case. The three new tests depend on this behavior, so if the owner wants `createConnection` to throw here, the tests change first." Open, for the owner; absorbed into finding 2 of the answer to the critic.
2. Nit. "`connection.ts:85`: `void connection.connection().execute(async () => undefined)` relies on Kysely internals. It works only because Kysely 0.29.9 creates its initialisation promise synchronously inside `execute`." Open.
3. Nit. "`connection.ts:59`: `findOpenedDatabase` does not match the meaning of `find` (`.claude/rules/naming.md`, Verbs table). [...] Similarly, `createRetryingDatabase` (`:67`) opens a file, which goes beyond \"changes nothing else\". Both are private, and no listed verb fits better." Open.
4. Nit. "`packages/database/test/fixtures/open-file.ts`: the Linux branch (`/proc/self/fd`) and the macOS branch of `isFileOpen` have never run." Open.
5. Nit. "`packages/database/src/errors/errors.ts`: `isDatabaseError` uses `instanceof`, not a cross-copy mark like `KernelError` has. #57 does not require the mark." Open.

### Critique (verdict: challenged)

1. For `code-reviewer`, then `test-writer` or `logic-developer`. "No test needs the retry in `prepare`; the review says the opposite. [...] the code reopens the file on each query until an open succeeds, and that open sets WAL and foreign keys. No test ever runs a query after a failed open that later succeeds. [...] **No retry** (`prepare` throws when the first open failed): all four cited tests still pass. [...] **Retry without the pragmas** (`new Database(...)` directly): only the not-a-database leak test catches it [...]. What would settle it: [...] A test that fails when the retry is removed [...] Or the retry is removed." Answered by `code-reviewer`: "The challenge holds. [...] My round 3 line \"Retry in `prepare`: the not-a-database test and the failed-open query test\" was wrong, and I take it back." Not sent to `test-writer` or `logic-developer`: the run stopped at the review limit. Open.
2. For `test-writer` and `code-reviewer`. "The eager open is forced by a fixture that crashes, not by an assertion. [...] Against an implementation that opens on first use, the test fails inside `isFileOpen` (`test/fixtures/open-file.ts:18` / `:38`) with `ENOENT`. Its own assertion never runs. [...] #57 does not ask for the file at creation. [...] The eager open is the root of the rest of the design: the swallowed error (`findOpenedDatabase`), the retry (challenge 1), the deferred raw error (review nit 1), and the three \"closing after a failed open\" tests that depend on it. What would settle it: the test-writer says which requirement says the file exists before any query, and cites it." Answered by `code-reviewer`: "The challenge holds. [...] No requirement says the file exists after `createConnection` before any query." Not sent to `test-writer`: the run stopped at the review limit. Open.
3. For `test-writer`. "The leak tests have never been seen to fail on Linux, where CI runs. [...] In CI (`ubuntu-latest`) they go through `/proc/self/fd`, which has never run, and no test checks that `isFileOpen` returns `true` for a file that is open. If that branch always returned `false` [...], all four leak tests would pass in CI and nobody would notice. What would settle it: one Linux run in which `isFileOpen` returns `true` for a database that is still open". Not sent: the run stopped at the review limit. Open.

Note of the critic, not a challenge: "Round 3 approves while review nit 1 stays open: should `createConnection` throw when the file cannot be opened, and with which code? Three tests now pin the opposite. That question is for the owner; whoever runs the delivery should make sure it is asked before the pull request is reviewed."

### Answer of `code-reviewer` to the critic (verdict: changes requested)

1. Should fix. "`packages/database/src/connection/connection.ts:71`: no test requires the retry in `prepare`, or the WAL and `foreign_keys` pragmas on a retried open. This breaks the CLAUDE.md rule: \"Do not write implementation code unless a failing test requires it\". Either: add a test that fails without the retry: a query after the directory appears succeeds, in WAL with `foreign_keys` = 1, and closing then releases the file; or remove the retry, so that `prepare` rejects when the first open failed." Open.
2. Should fix. "`connection.ts:68` (`let database = findOpenedDatabase(...)`) together with `connection.test.ts:350` and `:369`: only a fixture crash requires the eager open at creation and the swallowed error with it. No requirement of #57 asks for it. Either: the owner decides that the file must exist before any query, and a test named for that behavior pins it; or `isFileOpen` counts a missing file as not open, and the eager open and the swallow are argued again. This finding absorbs round 3 nit 1 (open errors are deferred and raw), since both depend on the same owner decision." Open.

The nits 2 to 5 of round 3 stand unchanged.

## Reports of the agents that did the work

`test-writer`, on the contract: "The spec names no function or field, so these names are my choice and need your agreement." The names are `createConnection`, `IConnectionSettings` with `dialect`, `path` and `busyTimeout`, `DatabaseError`, `isDatabaseError`, `TDatabaseErrorCode`; closing is the `destroy()` of Kysely.

`test-writer`, tests that passed without a red phase: "\"creates no file for a negative busy timeout\" and \"creates no file for a dialect other than sqlite\". The stub throws before touching the file system, so they pass now. [...] All 14 type tests. [...] `src/index.test.ts` (the export list), which passes once the stubs are exported." After round 1: the busy timeouts Infinity and NaN, "sets the largest busy timeout SQLite accepts", "sets a busy timeout of 5000 milliseconds when the busy timeout is undefined", and the two "releases the database file" tests for a connection that ran no query and for one that ran a query.

`test-writer`, after round 1: "A well-formed path whose directory does not exist makes better-sqlite3 throw a raw `TypeError` (\"Cannot open database because the directory does not exist\"). The spec does not say what error that should be, so I wrote no test for it."

`logic-developer`, after round 2: "It is still a question for the owner: should `createConnection` throw when the file cannot be opened, and with which error code? Answering it would need new tests first."

## Repeated runs

- `test-writer`, run 2: run 1 wrote no files, "Every write into `D:\\Projects\\ork\\.claude\\worktrees\\issue-57-sqlite-connection\\` was refused by a PreToolUse hook."
- `test-writer`, run 3: findings 1, 2, 5, 6 and 8 of round 1.
- `logic-developer`, run 2: findings 1 to 8 of round 1, after the tests of `test-writer`.
- `test-writer`, run 4: finding 1 of round 2.
- `logic-developer`, run 3: findings 1 to 6 of round 2, after the tests of `test-writer`.
- `code-reviewer`, rounds 2 and 3: a full review after each fix. Its fourth run answered the challenges of the critic and was not a review.

## Disagreements

None between the agents that did the work. `critic` and `code-reviewer` disagreed on whether tests require the retry in `prepare` and the open at creation; it ended with `code-reviewer` withdrawing both claims and its approval.

## Open at the end

- The two should-fix findings of the answer of `code-reviewer` to the critic: the retry in `prepare` that no test requires, and the open at creation that only a fixture crash requires.
- The question for the owner behind them, which the specification does not answer: whether the file is opened when the connection is created or on the first query, and whether `createConnection` throws when the file cannot be opened, and with which code of `DatabaseError`.
- Challenge 3 of the critic, and the parts of challenges 1 and 2 addressed to `test-writer`, were not sent.
- The nits 2 to 5 of round 3.
- The changes of the unit of work are uncommitted in the worktree: the state after the last `test-writer` run is staged, the last change of `logic-developer` to `packages/database/src/connection/connection.ts` is unstaged. `pnpm build`, `pnpm typecheck` and `pnpm test` passed on that state in round 3 (1345 tests).
