# Run: issue #57, open the SQLite connection from settings (second run)

- Unit of work: the whole of GitHub issue #57 of `Metanart/ork`, "Open the SQLite connection from settings", a sub-issue of epic #55
- Kind: Feature (label `kind:feature`)
- Route: test-first (`test-writer`, then `logic-developer`)
- Specification: GitHub issue #57 of `Metanart/ork` with its comments, with epic #55 for context, as changed by the owner on 2026-12-04 at 20:05Z: the file is opened when the connection is created, a failed open throws `OPEN_FAILED` (a new code of the epic) and is not retried, and the package checks settings without opening a file
- Date: 2026-12-04
- Outcome: approved
- Earlier run: `docs/runs/2026-12-04-issue-57-sqlite-connection.md`, stopped at its review limit. Its uncommitted work stayed in the worktree and was the starting point of this run. The change of the specification answers the question that run left for the owner.
- Workspace: the worktree `.claude/worktrees/issue-57-sqlite-connection` on the branch `feat/issue-57-sqlite-connection`, prepared by the session that started the run. The branch is stacked: it starts from commit `8531516`, the tip of the open pull request #97 for issue #56, not from `origin/main`. The unit of work is everything after that commit.
- Labels: `kind:feature`, `size:m`, `risk:medium`, `area:database`, `area:claude`, `delivery:pr-review`, `owner:approved`. `owner:approved` was removed and added again by the owner at 20:05:46Z, after the last edit of the issue body (20:05:43Z) and of the body of the epic (20:05:41Z).
- Profile: `standard` (`size:m` and `risk:medium`; `area:claude` asks for at least `standard`): no step before the work, the critique after the code review, 3 review rounds
- Raises: none. The diff touches `packages/database/**` (`area:database`), `.claude/rules/naming.md` (`area:claude`), and `.changeset/` and `docs/runs/` (no area); it calls for no stricter size, risk or concern.
- Models and efforts: as the definitions of the agents give. `test-writer` opus, effort high; `logic-developer` sonnet, effort high; `code-reviewer` opus, effort high; `critic` opus, effort high
- Agent runs: `test-writer` 3, `logic-developer` 3, `code-reviewer` 3 reviews and 1 answer to a challenge, `critic` 1
- Review rounds: 3 of 3 (code review)
- Findings by severity: blocker 0, should fix 3, nit 13 as written, of which 1 was re-graded to should fix
- Findings by check: code review round 1: nit 4, of which 1 was re-graded to should fix in the answer to the critic; round 2: should fix 2, nit 4; round 3: nit 5; critique: 2 challenges
- Stops: none
- Architectural review: did not run; the profile does not have it and the request did not ask for it

## Findings

### Round 1, code review (verdict: approve, changed to changes requested after the critique)

1. Nit, re-graded to should fix. "`packages/database/src/connection/connection.ts:13` (also used at `:39` and `:42`): `maxBusyTimeout` is an abbreviation. `.claude/rules/naming.md` (\"No abbreviations. The only ones allowed are `id`, ...\") does not allow `max`. A grep of `packages/*/src` finds no other `max…` or `min…` name. `largestBusyTimeout` would follow the rule and also match the test wording (\"the largest busy timeout SQLite accepts\"). This line was in the earlier run and was not flagged then." Fixed by `logic-developer` (`largestBusyTimeout`).
2. Nit. "`connection.ts:70`: `void connection.connection().execute(async () => undefined)` depends on Kysely internals. It is required: in Kysely 0.29.9, `RuntimeDriver.destroy` returns early when `#initPromise` is not set [...]. Without the dummy query, `destroy()` would never close the better-sqlite3 handle. The test \"releases the database file when a connection that ran no query is closed\" pins this. It works only because `acquireConnection` → `init` sets `#initPromise` synchronously." Open; `logic-developer`: "A change to avoid it would be a different mechanism, such as a custom driver, which no test asks for."
3. Nit. "`connection.ts:6-10` against `:33`: the type and the runtime check disagree on an explicit `busyTimeout: undefined`. At runtime, `assertConnectionSettings` and `createConnection` accept it. [...] Under `exactOptionalPropertyTypes`, `IConnectionSettings.busyTimeout?: number` makes that value a compile error. [...] `busyTimeout?: number | undefined` would make the two agree. This is minor and partly a matter of taste." Open; `logic-developer`: "Changing `IConnectionSettings` to `busyTimeout?: number | undefined` changes the public type, and no test requires it. The type test would have to come first." `test-writer`: "I did not add a type test that would widen the type; that is the owner's decision."
4. Nit. "`packages/database/src/errors/errors.ts:60-65`: `isDatabaseError` uses `instanceof`, without the `Symbol.for` mark that `KernelError` has (`packages/kernel/src/errors/errors.ts`). The epic's assumption \"like `KernelError`\" points that way, but #57 does not require it and no test would need it." Open.

### Critique (verdict: challenged)

1. For `test-writer` and `code-reviewer`. "The Linux file-release checks rest on a CI run that a stacked PR will not get. [...] `.github/workflows/pr-quality.yml:3-5` runs only on `pull_request: branches: [main]`. This branch is stacked on #97 [...]. If the PR for #57 targets #97's branch, PR Quality does not run at all. Then the Linux branch of `isFileOpen` (`packages/database/test/fixtures/open-file.ts:37-42`) never runs before review or merge. [...] Nobody has ever seen it return `true`. What would settle it: a green Linux run of `pnpm exec vitest run --project database` on this branch [...]. Until then, \"challenge 3 settled\" should not be recorded as answered." Answered, with no change of the work:
   - `code-reviewer`: "I agree with the critic's main point. [...] The premise that CI will not run does not hold for this delivery. [...] If `isFileOpenOnLinux` always returned `false`, `:143` would fail, because it expects `true`. If it always returned `true`, `:389` and the three \"releases the database file\" tests at `:394-423` would fail, because they expect `false`. So a green Linux CI run settles the question. [...] Before earlier challenge 3 is recorded as answered, the delivery must see a green `PR Quality` run (job `Checks`, step `Test`) on the pull request into `main`."
   - `test-writer`: "I am answering the challenge, not changing the tests. The critic is right, and I withdraw my earlier claim that challenge 3 is settled. It must stay recorded as open until a Linux run is green."
   - Open until the `Test` step of `PR Quality` passes on the pull request into `main`.
2. For `code-reviewer`. "A breach of a written rule is graded as a nit. [...] The reviewer quotes the rule that breaks: `.claude/rules/naming.md`, \"No abbreviations. The only ones allowed are `id`, …\". Yet it files the finding as a nit. `.claude/agents/code-reviewer.md:44` keeps \"nit\" for \"a matter of taste\". [...] What would settle it: the reviewer either re-grades the finding as should-fix, or says why an explicit naming rule counts as taste here." Answered by `code-reviewer` with a change of its verdict: "The challenge holds, and I am re-grading the finding to should fix." The finding was then fixed, see round 1, finding 1.

The critic also listed what holds: every scenario of #57 has a test that can fail on a realistic mistake; the mistakes it tried are each caught by a named test; the floating `void connection.connection().execute(...)` is required by two tests; "Removing `IDatabaseErrorOptions` is not a public API break: `HEAD` exports nothing (`export {}`), so it never shipped."

### Round 2, code review (verdict: changes requested)

1. Should fix. "The `create` verb does not match what `createConnection` does (`packages/database/src/connection/connection.ts:65`, exported through `packages/database/src/index.ts:2`). `naming.md`, Verbs: `create` \"builds a new object from its arguments and changes nothing else\" and throws \"only for invalid arguments\". [...] `createConnection` creates the database file on disk and switches it to WAL mode, a lasting change to the file. It also throws `OPEN_FAILED` [...]. The specification uses \"open\" for this action: the title of #57 is \"Open the SQLite connection from settings\", and #60 says \"In its `start` hook `database` opens the connection\" and \"closes the connection\". No verb in the table fits, so `open` is allowed: `openConnection`. [...] The owner may decide otherwise. The body of #57 says \"creating the connection throws `OPEN_FAILED`\", and `test-writer` asked in the earlier run for agreement on the names. If the owner reads that wording as fixing the name, this finding is closed by the owner's decision, not by a rename. The delivery should put the question to the owner." Fixed: the tests, the declaration and the export renamed by `test-writer`, the changeset by `logic-developer`. The name `openConnection` is put to the owner in the pull request.
2. Should fix. "The verb `read` is used outside its one allowed object (`packages/database/src/connection/connection.test.ts:31` `readPragma`, `:36` `readJournalModeOfFile`, `:45` `readTableNames`; `packages/database/test/fixtures/open-file.ts:29` `readDescriptorTarget`). `naming.md`, Verbs: \"Some verbs are fixed by the specification and are used only with their own object\". For `read`, that object is \"the contributions of an extension point\". The rule has no exemption for tests. [...] There is a precedent in merged code: `packages/kernel/src/index.test.ts:52` `readEntryPointSource` breaks the same rule. It is outside this unit of work, so I do not report it here, but the owner may want to weigh it." Fixed by `test-writer` (`getPragma`, `getJournalModeOfFile`, `getTableNames`, `findDescriptorTarget`).
3. Nit. "`packages/database/test/fixtures/open-file.ts:15-27` and `:51-59`: `isFileOpen` does not match the meaning of `is`. `is` has \"no side effects\" and throws \"never\". On Windows the function renames the file and renames it back, and it rethrows any error other than \"busy\" (for example `ENOENT`). The `is` prefix is required for a boolean function by `naming.md` (Forms), so the two rules pull against each other for a probe like this. The net effect on the file is zero." Open; `test-writer`: "On Windows the only way I found to tell whether this process holds the file open is to rename the file and rename it back. [...] I leave the nit to the owner."
4. Nit. The dummy query depends on Kysely 0.29.9 internals. Unchanged from round 1, open.
5. Nit. An explicit `busyTimeout: undefined` passes at runtime but is a compile error. Unchanged from round 1, open.
6. Nit. `isDatabaseError` uses `instanceof` without the `Symbol.for` mark. Unchanged from round 1, open.

### Round 3, code review (verdict: approve)

1. Nit. "The changeset says the same thing twice (`.changeset/sqlite-connection.md:5`). It now reads \"The database file is opened when the connection is opened\". The rename lost the useful part of the old sentence: the file is opened by `openConnection`, not on the first query (#57, Constraints). Suggested wording: \"The database file is opened by `openConnection`, not on the first query\". This is wording in release notes only." Open.
2. Nit. "`isFileOpen` does not fit the meaning of `is` (`packages/database/test/fixtures/open-file.ts:15-27`). This is unchanged." Open.
3. Nit. "The dummy query depends on Kysely internals (`connection.ts:70`). This is unchanged." Open.
4. Nit. "The type and the check disagree on an explicit `busyTimeout: undefined` (`connection.ts:9` against `:33`). This is unchanged. [...] whether to widen the public type is for the owner." Open.
5. Nit. "`isDatabaseError` uses `instanceof` without a `Symbol.for` mark (`packages/database/src/errors/errors.ts:60-65`). This is unchanged. #57 does not require the mark." Open.

"Open for the delivery, not a finding against the code: The Linux branch of `isFileOpen` has never run. That question is settled only when the `Test` step of `PR Quality` (`ubuntu-latest`) passes on the pull request into `main`. The owner should confirm the name `openConnection`."

## Reports of the agents that did the work

`test-writer`, on the challenges of the critic of the earlier run that had not reached it:

- "**Challenge 1 (the retry in `prepare`):** the spec now says \"The open is not retried\", and the throw at creation makes a retry impossible to reach through the public API. [...] The fix is to remove the retry and the swallow; no test asks for a retry." Removed by `logic-developer`.
- "**Challenge 2 (open at creation was forced only by a fixture crash):** the spec now requires it. Two tests named for it assert it directly, without a fixture crash: the file exists right after `createConnection`, and the file is open right after it."
- "**Challenge 3 (the Linux branch of `isFileOpen` was never seen to return `true`):** I tried to run the suite on Linux through WSL. The only distro, `UbuntuMain`, fails to attach its disk [...], and Docker is not installed. So I have no Linux run to show. Instead, \"keeps the database file open while the connection is open\" expects `isFileOpen(path)` to be `true` for an open database."

`test-writer`, scenarios it could not fully test: "**\"No file is created\" for a missing or an empty path** (scenario 6) is still untested. There is no target file to check, and listing the shared working directory would be flaky. This is the same answer `code-reviewer` accepted in the previous run." and "**`foreign_keys` and the busy timeout at creation:** both are settings of one connection, so they cannot be read from outside before a query. They are covered only through a query on the connection."

`test-writer`, behavior tests that passed without a red phase in its first run: the tests of the open at creation ("creates the database file when the connection is created", "keeps the database file open while the connection is open", "puts the database file in WAL mode when the connection is created, before any query"), every test of `assertConnectionSettings`, "creates no directory for a path in a directory that does not exist", "leaves the file closed when it is not a database", "has no details for a code without extra data" and the export list, each "**Passes at once**" because the code of the earlier run already did it. The ten tests of `OPEN_FAILED` and of the details of `DatabaseError` were red on assertions. The renames of round 2 passed without a red phase: "The change is a pure rename of code that already works."

`test-writer`, on the contract: `assertConnectionSettings` is the public check of settings; `DatabaseError` has `details`, typed by code (`OPEN_FAILED: { readonly path: string }`); "`TDatabaseErrorOptions` replaces `IDatabaseErrorOptions`, which is removed"; "**`MIGRATION_FAILED` details** (module id, migration name) are in the epic but belong to #58 and #59."

## Repeated runs

- `test-writer`, run 2: challenge 1 of the critic; it answered and changed no file.
- `logic-developer`, run 2: the finding `code-reviewer` re-graded to should fix after the critique (`maxBusyTimeout`).
- `test-writer`, run 3: findings 1 and 2 of round 2.
- `logic-developer`, run 3: what was left of finding 1 of round 2 outside the tests (the changeset).
- `code-reviewer`, rounds 2 and 3: a full review after each fix. Its run between rounds 1 and 2 answered the challenges of the critic and was not a review.

## Disagreements

None. `code-reviewer` accepted challenge 2 of the critic and changed its verdict; `test-writer` and `code-reviewer` answered challenge 1 in the same way.

## Open at the end

- The name of the public function, `openConnection`, is for the owner to confirm; the body of #57 speaks of "creating the connection" and names no function.
- Challenge 1 of the critic: the Linux branch of the fixture `isFileOpen` has never run. It is settled by a green `Test` step of `PR Quality` on the pull request into `main`.
- The five nits of round 3.
- "No file is created" is not tested for settings without a path or with an empty path: there is no file to look for.
