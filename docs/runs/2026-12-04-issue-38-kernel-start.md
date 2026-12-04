# Run: issue #38, remove the shared module list and the unneeded copy from the kernel start

- Unit of work: GitHub issue #38 of `Metanart/ork`, "Remove the shared module list and the unneeded copy from the kernel start", with its comments
- Kind: Refactoring (label `kind:refactor`)
- Route: restructure (`logic-developer`), preceded by a tests-only step (`test-writer`) because the specification's completion criteria require "Missing coverage of the preserved behavior is added before the structure changes"
- Specification: GitHub issue #38 of `Metanart/ork`, with its comments
- Date: 2026-12-04
- Outcome: approved
- Labels: `kind:refactor`, `delivery:pr-review`, `owner:approved`, `agent:working`, `size:s`, `risk:low`, `area:kernel`
- Profile: `standard` (`light` from `size:s` and `risk:low`, raised by `area:kernel`): critique after the code review, 3 review rounds, models and efforts as the agents define
- Raises during the delivery: none. The diff touches only `packages/kernel/**`; `.claude/rules/naming.md` is unchanged.
- Agent runs: `test-writer` 2, `logic-developer` 1, `code-reviewer` 2, `critic` 1
- Review rounds: 2 (code review)
- Findings by severity: blocker 0, should fix 0, nit 1
- Findings by check: code review round 1: none; code review round 2: nit 1
- Critic challenges: 2
- Stops: an earlier start of this delivery on the same day stopped before any agent ran, because the issue had no `size:`, `risk:` and `area:` labels. The caller set them with the owner's agreement and restarted the delivery.

## Findings and challenges

### Round 1, code review (verdict: approve)

"No findings: no blockers, nothing to fix, no nits."

### Critique (verdict: challenged (minor))

1. "The \"returned list after start\" test cannot fail for any change in the scope of #38". "`kernel.test.ts:693`, \"stops only the modules the asynchronous module source returned when the host adds a module to the returned list after start\"." "Who answers: `test-writer`, and `code-reviewer` for accepting it." "What would settle it: a concrete edit to `kernel.ts` within the scope of #38 that makes this test fail while every other test in the file passes. If nobody can name one, drop the test, or at least do not describe it in the PR as covering the copy removal."
   - `test-writer` (run 2): "I could not find an edit to `kernel.ts` within the scope of #38 that fails this test while every other test passes." Test removed.
   - `test-writer` also reported: "**The window exists.** The critic said the host \"has no window to change the list during start\". It does, at the microtask level [...] Removing the copy therefore changes behavior in a corner case, which contradicts the issue's claim that nothing else can reach the list." "**HEAD (with copy):** only N=0 picks up `billing` (1 failed, 6 passed). **Current (no copy):** N=0 and N=1 pick it up (2 failed, 5 passed)." "Whether the issue should mention this is a decision for you or the owner."
   - `code-reviewer` (round 2): "**The challenge holds.** In round 1 I accepted the test [...]. That was wrong. The test could not fail for any change within the scope of #38."
2. "The asynchronous-source context-extension test repeats existing tests for the mistake it was written to catch". "`kernel.test.ts:2760`, \"rejects start with LIFECYCLE_FAILED, not MODULE_SOURCE_FAILED, ... from the asynchronous module source\"." "Who answers: `test-writer`." "If they do, the test adds nothing beyond them. If it is kept anyway, the PR should not present it as closing a gap."
   - `test-writer` (run 2): "Result: 3 failed, 143 passed. The three were the DUPLICATE_MODULE test (833), the INVALID_MANIFEST test (845) and this test (2760), each getting `MODULE_SOURCE_FAILED`." "So the existing tests already catch the mistake I named". Test removed.

### Round 2, code review (verdict: approve)

1. Nit. "N1. PR wording, not code: removing the copy has a small effect a host can observe." "`packages/kernel/src/kernel/kernel.ts:194`, `return await moduleSource()`." "If it changes that array one microtask after its promise settles, the change now reaches the kernel. Before, it did not." "the code does exactly what the specification asks: \"used as it is received, without a copy\"." "the PR should not claim that removing the copy has no observable effect at all. The owner may want to add one line to the issue about it. It needs no test: pinning either outcome would pin a timing accident." Open, for the PR and the owner.

## Repeated runs

- `test-writer` run 2: challenges 1 and 2 of the critic. Both tests it added in run 1 were removed; `kernel.test.ts` matches HEAD.
- `code-reviewer` run 2: full review after the changed work, which also answered the part of challenge 1 addressed to `code-reviewer`.

## Disagreements

None.

## Open at the end

- Nit N1 of code review round 2: the observable effect of removing the copy at the microtask level, for the PR wording and, if the owner wants, a line in the issue.
