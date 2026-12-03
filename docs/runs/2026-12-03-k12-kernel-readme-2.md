# Run: K12, kernel README, fix of the open nits

- Unit of work: the README part of story K12 "End-to-end scenario and public API" of `docs/epics/kernel.md`. This run follows the run recorded in `2026-12-03-k12-kernel-readme.md`: the caller asked that the five nits left open by its round 2 review be fixed before the pull request.
- Kind: Documentation (label `documentation`)
- Route: documentation (`docs-writer`)
- Specification: `docs/epics/kernel.md`, story K12 (no GitHub issue). The epic is not changed in this unit of work.
- Date: 2026-12-03
- Outcome: approved
- Agent runs: `docs-writer` 1, `code-reviewer` 1
- Review rounds: 1 (code review); the third review of this unit of work counted together with the earlier run
- Findings by severity: blocker 0, should fix 0, nit 1
- Findings by check: specification (statement not verified against the code) 1
- Stops: none

## Reason for the run

The caller: "the five nits the round 2 review left open have to be fixed. [...] the pull request is written from `.github/PULL_REQUEST_TEMPLATE/docs.md`, and its checklist says \"Every statement is verified against the code\". Four of the open nits are statements the reviewer found untrue or contradicting the README itself, so that point cannot be honestly checked while they stand. The fifth is a word the glossary rules out." And: "For findings 2 and 3 the README follows the code, not the wording of the epic."

The five nits are quoted in `2026-12-03-k12-kernel-readme.md`, round 2.

## Findings

### Round 1 of this run, code review (verdict: approve)

Status of the five nits sent to `docs-writer`, as `code-reviewer` reported:

- `README.md:146`: "resolved. It now reads \"The errors of the checks in steps 2 to 5 reach the caller as they are\", so it no longer covers the context-extension error."
- `README.md:285`: "resolved, and it follows the code."
- `README.md:288` and `:292`: "resolved."
- `README.md:11` and `:30`: "resolved."
- `README.md:188`: "resolved."

New finding:

- Nit, `packages/kernel/README.md:146`: "says \"The errors of the checks in steps 2 to 5 …\", but the codes it lists include `MODULE_SOURCE_FAILED`. Step 2 does no check: it only gets the definitions. That error comes from wrapping a module source that throws or rejects (`packages/kernel/src/kernel/kernel.ts:174-180`). The sentence lists the codes explicitly, so its meaning is still clear. \"The kernel errors raised in steps 2 to 5 …\" would be exact."
  - Outcome: still open. Passed on to the caller as a nit. The review limit of three reviews for this unit of work is reached.

## Repeated runs

- `docs-writer`: the five nits of the earlier run's round 2, on the caller's request.
- `code-reviewer`: review of the fix.

## Disagreements

None.

## Points the agents settled

- `docs-writer`: "Line 30 was not in the finding's text for line 11, but it names the same two packages, so I changed it too."
- `docs-writer`: "Line 77 still says \"The registries find an entry by the key id\". I left it: it is not a module contribution, so the glossary rule on \"entry\" does not apply there."
- `code-reviewer`: "Findings 2 and 3 now differ in wording from the epic's error table (`docs/epics/kernel.md:112,115,119`). The owner asked for this, and the README text is the exact one. The epic was not changed."

## Still open

- The nit on `README.md:146` above.
- The places where the code and the epic disagree, listed in `2026-12-03-k12-kernel-readme.md`, and now also the wording of the error table rows at `docs/epics/kernel.md:112,115,119`.
