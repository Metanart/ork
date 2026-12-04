# Run: issue #56, make `@metanart/database` a package that builds, tests and publishes

- Unit of work: the whole of GitHub issue #56 of `Metanart/ork`, "Make `@metanart/database` a package that builds, tests and publishes", a sub-issue of epic #55
- Kind: Infrastructure (label `kind:infrastructure`)
- Route: infrastructure (`infra-developer`)
- Specification: GitHub issue #56 of `Metanart/ork` with its comments, with epic #55 for context
- Date: 2026-12-04
- Outcome: approved
- Labels: `kind:infrastructure`, `size:m`, `risk:low`, `area:database`, `area:tooling`, `delivery:pr-review`, `owner:approved`, `agent:working`. `owner:approved` was added by the owner at 18:52:32Z, after the last edit of the issue body (18:52:20Z) and the comment that records the change of the specification (18:52:21Z).
- Profile: `light` (`size:m` and `risk:low`, no area or concern that raises it): no step before the work, no step after the code review, 2 review rounds
- Raises: none. The diff touches `packages/database/**` (`area:database`), the root files `tsconfig.json`, `vitest.config.ts` and `pnpm-lock.yaml` (`area:tooling`), and `.changeset/` and `docs/runs/` (no area); it calls for no stricter size, risk or concern.
- Models and efforts: `infra-developer` haiku, effort medium (its definition gives sonnet, high); `code-reviewer` opus, effort high, as its definition gives
- Agent runs: `infra-developer` 1, `code-reviewer` 1
- Review rounds: 1 of 2 (code review)
- Findings by severity: blocker 0, should fix 0, nit 2
- Findings by check: code review round 1: nit 2
- Stops: none
- Architectural review: did not run; the profile does not have it and the request did not ask for it

## Findings

### Round 1, code review (verdict: approve)

1. Nit. "`packages\database\test\integration\smoke.test.ts:7-8`: one `it` checks two things, `database.open` and the query result. `.claude/rules/testing.md` asks for \"One behavior per test\". The `open` assertion is close to an arrange check, so this is a matter of taste." Open.
2. Nit. "Same file, the name `smoke.test.ts`: the testing rules say \"A file is named after the scenario it checks\". \"smoke\" is a kind of test, not a scenario. A name like `open-in-memory-database.test.ts` would follow the rule more literally. Also taste." Open.

Not done by the review: "I did not do the \"fresh clone\" step literally: cloning and installing are outside what I may do. The worktree's own install, with the build ignored, stands in for it."

## Reports of the agent that did the work

`infra-developer` reported, under "Not verified":

- "Changeset status: `pnpm exec changeset status --since=origin/main` reports \"no changesets found\" because it reads committed changes only and the changeset is not committed yet. Run it after the commit."
- "The version after the changeset: the expected `0.1.0` follows from the `minor` bump. `changeset version` was not run because it rewrites files."
- "Fresh clone: the spec's verification runs on a fresh clone. I ran the commands in the worktree, which has the same committed configuration, but not in a clone."
- "Publishing: nothing was published and the Release workflow was not run. Publishing needs the `CHANGESET_TOKEN` secret and a merged Version PR."

On the dependency the specification does not name: "`@types/node@^26.6.11` (needed for `types: [\"node\"]`; the version is already in the lockfile through `browser-testing`). If the caller prefers `types: []`, `@types/node` can be removed." The code review on the same point: "Node types only: `\"types\": [\"node\"]` in both tsconfigs, `@types/node ^26.6.11` as in `browser-testing`".

## Repeated runs

None.

## Disagreements

None.

## Open at the end

- The two nits of the code review about `packages/database/test/integration/smoke.test.ts`.
- The verification "on a fresh clone" was done in a new worktree with a fresh `pnpm install`, not in a clone; the CI run of the pull request is the first run on a clean checkout.
- Publishing was not exercised: the first release needs the Version PR of the changesets workflow.
