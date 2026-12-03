# Run: issue #31, release automation

- Unit of work: GitHub issue #31 "Automate versioning, tagging and publishing of packages to GitHub Packages"
- Kind: Infrastructure (label `infrastructure`)
- Route: infrastructure (`infra-developer`)
- Specification: GitHub issue #31 in Metanart/ork, with its comment
- Date: 2026-12-03
- Outcome: stopped. The code review approved in round 3. The security review requested changes in round 1. Its findings need fixed work that has to pass both reviews again, and the limit of three code reviews is reached. Nothing was committed.
- Agent runs: `infra-developer` 3, `code-reviewer` 3, `security-reviewer` 1
- Review rounds: code review 3, security review 1
- Findings by severity (each round counted on its own; repeated findings counted again):
  - code review: should fix 4 (round 1: 2, round 2: 1, round 3: 1, the same delivery-label item as round 1), nit 5 (round 1: 2, round 2: 2, round 3: 1), info 1 (round 1)
  - security review: should fix 2, nit 1
- Findings by check:
  - code review: project rule (no comments) 1, delivery level 2 (round 1, carried open through rounds 2 and 3), documentation that no longer matches the code 1, decision record accuracy 2, tarball source maps 3, token permissions note 1
  - security review: action pinning 1, secrets in the build step 1, dependency cache 1
- Stops:
  - After security review round 1: changes requested, and the fixed work would need a fourth code review, beyond the limit of three.

## Findings

### Round 1, code review (verdict: changes requested)

- Should fix, `.github/workflows/release.yml:25` and `:38`: "contain YAML comments the task did not ask for. Line 25 copies the comment from `pr-quality.yml`. Line 38 is a new comment explaining `CHANGESET_TOKEN`. Rule broken: CLAUDE.md \"Comments and documentation: Do not add comments to code … unless explicitly asked to\" (also DR 0015). The older workflows do carry comments, so \"follow the existing conventions\" pulls the other way. The written rule is explicit, though, and the reason for the token is already recorded in DR 0018."
  - Outcome: fixed by `infra-developer` (run 2).
- Should fix, delivery level: "Issue #31 has `delivery:auto-merge`. This diff touches `.github/workflows/`, the root and package `package.json` files, `docs/decisions/` and `docs/project/intent.md`. Each of these fails the auto-merge condition \"only new test files and documentation … except `CLAUDE.md` and `docs/project/intent.md`\". Rule: CLAUDE.md \"Delivery level\". The agent has to replace `delivery:auto-merge` with `delivery:pr-review` on the issue and the PR, and say in the PR which condition failed. Lowering the level does not remove `owner:approved`."
  - Outcome: still open. It is a label change, which the caller makes; the agents of this run do not change labels.
- Nit, `packages/kernel/package.json:20-23` and `packages/browser-testing/package.json:29-32`: "the tarballs ship `*.js.map` and `*.d.ts.map`, but those files point to `../src/*.ts`, which is not shipped (`sourceMap` and `declarationMap` in `packages/tsconfig/base.json`). The result is dangling maps and a \"go to definition\" that leads nowhere for consumers. Either ship `src` or drop the maps from `files`."
  - Outcome: still open.
- Nit, `docs/decisions/0018-publish-to-github-packages-with-changesets.md:31`: "gives the wrong reason the branch check does not fire. It says the branch check of the git hooks \"does not run\" in CI. In fact husky 9 does install the hooks in CI [...] The check is avoided because `changesets/action@v2` commits and pushes tags through the GitHub API (`push-with-git-cli` defaults to `false`), so no local `git commit` or `git push` runs. If `push-with-git-cli: true` were ever set, the pre-commit hook would reject `changeset-release/main`."
  - Outcome: still open.
- Info: "tags are pushed by the action with `github-token`, which is `CHANGESET_TOKEN`, not `GITHUB_TOKEN`. That token therefore needs Contents write for tags as well as for the Version PR. DR 0018:22 mentions it only for the Version PR."
  - Outcome: still open.

### Round 2, code review (verdict: changes requested)

- Should fix, `packages/kernel/README.md:25`: "still says \"`@metanart/kernel` is a private workspace package.\" This change removes `private` from `packages/kernel/package.json` and publishes the package. The sentence is now false. It also ships to every consumer: `package/README.md` is inside `metanart-kernel-0.0.0.tgz`."
  - Outcome: fixed by `infra-developer` (run 3).
- Nit, `docs/decisions/0018-publish-to-github-packages-with-changesets.md:31`: the same point as the round 1 nit: "That reason is not accurate. [...] The record would be more accurate if it named that dependency."
  - Outcome: still open.
- Nit: "The kernel and browser-testing tarballs ship `*.js.map` and `*.d.ts.map` files whose `sources` point to `../src/*.ts`. The `src` folder is not packed, so the maps lead nowhere. Cause: `declarationMap` and `sourceMap` in `packages/tsconfig/base.json:18-19`. That setting predates this change."
  - Outcome: still open.
- The delivery-level finding of round 1 is reported as still open.

### Round 3, code review (verdict: approve)

- Should fix (still open from round 1): "Issue #31 still has `delivery:auto-merge` (with `owner:approved`). [...] the label has to change to `delivery:pr-review` on the issue and the PR, and the PR must say which condition failed. Lowering the level does not remove `owner:approved`."
  - Outcome: still open, for the caller.
- Nit, `packages/tsconfig/base.json:18-19`: "has `declarationMap` and `sourceMap` set, so the kernel and browser-testing tarballs ship `*.js.map` and `*.d.ts.map` files. These maps point to `../src/*.ts`, and `src` is not in the tarball. [...] Fix: either add `src` to `files` or turn the maps off for the published build."
  - Outcome: still open.

### Round 1, security review (verdict: changes requested)

- Should fix, `.github/workflows/release.yml:37` (`changesets/action@v2.1.2`) and `:25` (`pnpm/action-setup@v6`): "third-party actions on movable tags run in the job that holds the PAT. [...] What a fix must guarantee: every non-`actions/*` action in this job is pinned to a full commit SHA, with the version in a trailing comment."
  - Outcome: still open. Not sent for a fix: the fixed work would need a fourth code review.
- Should fix, `package.json:22` (`"release": "pnpm build && changeset publish"`), used at `release.yml:41`: "the build runs inside the step that holds both secrets. [...] Child processes started by the action inherit that environment, so `pnpm build`, and everything turbo and tsc load, can read both tokens. [...] What a fix must guarantee: the build runs in its own step with no secrets in its environment, before the changesets step. The publish script then only runs `changeset publish`. Optionally, set `persist-credentials: false` on checkout so the job token is not left on disk for later steps."
  - Outcome: still open, for the same reason.
- Nit, `release.yml:30` (`cache: pnpm`): "Turning the cache off in this job removes cache poisoning as a way to tamper with releases."
  - Outcome: still open.
- Could not assess, as `security-reviewer` wrote: the scope of `CHANGESET_TOKEN` ("It should be limited to this repository with contents and pull-request write only, and have an expiry"), whether `changesets/action@v2.1.2` is a genuine release and how it writes git credentials, and the ruleset and tag protection.

## Repeated runs

- `infra-developer` run 2: code review round 1, the finding about the comments in `.github/workflows/release.yml`.
- `infra-developer` run 3: code review round 2, the finding about `packages/kernel/README.md:25`.
- `code-reviewer` runs 2 and 3: full reviews after each fix.

## Disagreements

None.

## Open at the end

- Security review round 1: two should-fix findings and one nit, quoted above.
- The delivery level: issue #31 has `delivery:auto-merge`, and the diff fails its conditions.
- Code review nits: the source maps in the kernel and browser-testing tarballs, and the stated reason in DR 0018 line 31 why the branch check does not run. Also the info item about the token that pushes the tags.

## After the run

The calling session fixed the findings of security review round 1 and two items of the code review:

- `pnpm/action-setup` and `changesets/action` are pinned to the commit SHAs of `v6.1.1` and `v2.1.2`, without trailing comments, because of the rule against comments in code.
- The build runs in its own step before the changesets step, the `release` script only runs `changeset publish`, checkout has `persist-credentials: false`, and the job has no pnpm cache.
- DR 0018 gives the real reason the branch name check does not fire, and says that `CHANGESET_TOKEN` also creates the tags.
- The source maps that point to the missing `src` were left as they are.

A second security review of the fixed work approved it with nits and info items only.
