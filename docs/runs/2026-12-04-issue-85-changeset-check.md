# Run: issue #85, check in CI that a pull request that changes a package carries a changeset

- Unit of work: the whole of GitHub issue #85 of `Metanart/ork`, "Check in CI that a pull request that changes a package carries a changeset", a sub-issue of epic #84
- Kind: Infrastructure (label `kind:infrastructure`)
- Route: infrastructure (`infra-developer`)
- Specification: GitHub issue #85 of `Metanart/ork` with its comments, with epic #84 for context. Run 1 used the first version; run 2 used the version the owner edited after run 1 stopped.
- Date: 2026-12-04
- Outcome: approved (run 2). Run 1 was blocked: the specification contradicted itself.
- Labels: `kind:infrastructure`, `size:s`, `risk:low`, `area:tooling`, `delivery:pr-review`, `agent:working`. Run 1: no `owner:approved`, delivered on the owner's direct instruction, as the caller stated in the task. Run 2: `owner:approved` added by the owner for the edited specification, and the owner's direct instruction as before.
- Profile: `light` (`size:s` and `risk:low`, no area or concern that raises it): no step before the work, no step after the code review, 2 review rounds
- Raises: none. The diff touches `.github/workflows/pr-quality.yml` (`area:tooling`) and `.changeset/config.json` (no area); it calls for no stricter size, risk or concern.
- Models and efforts: `infra-developer` haiku, effort medium (its definition gives sonnet, high); `code-reviewer` opus, effort high, as its definition gives
- Agent runs: `infra-developer` 2, `code-reviewer` 2
- Review rounds: 2 of 2 (code review). Round 1 in run 1, round 2 in run 2: the second run continues the same unit of work, so its review counted as round 2.
- Findings by severity: blocker 0, should fix 1, nit 1; notes for the caller 4
- Findings by check: code review round 1: should fix 1, nit 1, notes for the caller 4; code review round 2: none
- Stops: run 1, after code review round 1. The specification contradicted itself: "How to verify" asked that the failing step "names the package", and the constraint "The step uses the check that the changesets tool provides, with no logic of its own" leaves the tool's message, which names no package. Nothing was committed. Run 2: no stop.

## Findings

### Round 1, code review, run 1 (verdict: changes requested)

1. Should fix. "`.changeset/config.json:8`: `changedFilePatterns` leaves out `**/*.test.tsx`." "The project counts `*.test.tsx` as a test file in two places: `.claude/rules/testing.md:6` (the paths of the testing rules) and `packages/eslint-config/importConfig.mjs:24` (`testOnlyFiles`). I reproduced it in a scratch repo with the worktree's changesets CLI 3.1.0 and this exact config: a change made only of `packages/ds/src/b.test.tsx` fails `changeset status --since=main` with exit 1." "Requirement it breaks: the #85 constraint \"A change limited to test files and fixtures of a package needs no changeset\"." Fixed in run 2 by `infra-developer`; round 2: "fixed. `!**/*.test.tsx` is at `.changeset/config.json:13`."
2. Nit. "`.github/workflows/pr-quality.yml:49`: the Version PR is exempted only by `github.head_ref != 'changeset-release/main'`." "A pull request from a fork whose branch has that name would also skip the step. Adding `github.event.pull_request.head.repo.full_name == github.repository` would tie the exemption to the real Version PR." "It is only a nit: anyone can pass the step with an empty changeset anyway, so this is not a security boundary." Fixed in run 2 by `infra-developer`; round 2: "fixed. `pr-quality.yml:49` now skips the step only when the head repo is this repository and the branch is `changeset-release/main`. A fork branch with that name is still checked."

Notes for the caller from the same review:

1. "The step does not name the package. \"How to verify\" says the failing step \"names the package\". The tool cannot do that. I confirmed it in the source (`@changesets/cli@3.1.0/dist/status.mjs:22-30`) and by running it, also with `--verbose`." "The constraint \"The step uses the check that the changesets tool provides, with no logic of its own\" rules out adding that logic. The specification contradicts itself here, and the owner decides. infra-developer reported this correctly." Answered by the owner: the specification was edited; "The failure gives the message of the changesets tool as it is."
2. "The tool does not check that every changed package has a changeset. `status.mjs:25` fails only when the PR has no changeset at all. I reproduced it: a PR that changes `@metanart/kernel` and `@metanart/ds` with a changeset only for kernel exits 0. The Goal of the issue (\"changes a package without a changeset fails CI\") reads stricter than that." "it is for the owner to know, not for the developer to fix." Answered by the owner: "This limit of the tool is accepted" is now in the Constraints.
3. "`*.stories.tsx` files are not exempt. `importConfig.mjs:25` treats them as test-only code, but #85 does not call stories test files, so I do not count this as a finding. The owner may want them exempt too." Answered by the owner: stories are now exempt in the specification; made in run 2 by `infra-developer` (`!**/*.stories.tsx` in `.changeset/config.json`).
4. Not verifiable locally: "the `if:` expression in real GitHub Actions; the `--since=<base sha>` behavior on the pull_request merge checkout; the Dependabot PR and Version PR skips; \"Checks fails\" on a real PR." Open.

### Round 2, code review, run 2 (verdict: approve)

No findings: "I found no findings: no blockers, nothing to fix and no nits. Both round 1 findings are resolved."

Not verifiable locally, from round 2: "A real GitHub Actions run: how the `if` expression evaluates, and that Dependabot PRs and the release workflow's Version PR are actually skipped." "How `changeset status --since=<base.sha>` behaves on GitHub's `refs/pull/N/merge` checkout. I reasoned that the merge base there is `base.sha`, but I could not run it." Open.

## Reports of the agent that did the work

Run 1, `infra-developer` reported, under "NOT MET": "The spec says a failing step \"names the package\". The changesets tool does not: its error says only that some packages changed with no changesets. Naming would need a script that lists the changed packages, which is logic. Per the rules I did not write it. The owner decides whether to accept the tool's message or to add a test-first script."

Run 2, `infra-developer` reported for the caller: "Decide whether to exempt packages/*/src/test-runtime/** too: the eslint config's testOnlyFiles lists it, but the spec does not name it, so I did not add it." Round 2 of the code review on the same point: "`src/test-runtime/**` is deliberately not exempted. It is not named in the spec and it is source code, so I agree with leaving it in."

## Repeated runs

- `infra-developer`, run 2: the owner edited the specification after run 1 stopped (accepted the tool's message, exempted `*.stories.tsx`, accepted the two-package limit), and the should-fix finding 1 and the nit 2 of round 1 were open.
- `code-reviewer`, run 2 (round 2): review of the changed work against the edited specification.

## Disagreements

None.

## Open at the end

- The checks that cannot be run locally: the `if:` expression in GitHub Actions, the Dependabot and Version PR skips, `--since="$BASE_SHA"` on the pull request merge checkout, and the `Checks` status on a real pull request.
- The question of `infra-developer` whether `packages/*/src/test-runtime/**` should be exempt, for the owner.
