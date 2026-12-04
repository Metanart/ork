# Run: issue #87, charge each review round to the check that caused it (second run)

- Unit of work: the whole of GitHub issue #87 of `Metanart/ork`, "Charge each review round to the check that caused it", a sub-issue of epic #84
- Kind: Infrastructure (label `kind:infrastructure`)
- Route: infrastructure (`infra-developer`)
- Specification: GitHub issue #87 of `Metanart/ork` with its comment, and epic #84 with its Rules section (rule 4)
- Date: 2026-12-04
- Outcome: approved. Code review round 2 of 3 approved with 1 nit open. Delivered as a pull request that waits for the owner.
- Earlier run: `docs/runs/2026-12-04-issue-87-review-round-budget.md`, stopped at the review limit with 1 should fix open. This run started from its uncommitted work, on the request of the session that coordinates the epic.
- Labels: `kind:infrastructure`, `size:s`, `risk:low`, `area:agents`, `delivery:pr-review`, `owner:approved`, `agent:working`
- Profile: `standard` (`size:s` and `risk:low` give `light`; `area:agents` requires at least `standard`): no step before the work, critique after the code review, 3 review rounds
- Raises: none. The diff touches `.claude/skills/deliver/SKILL.md` (`area:agents`), which the labels name, and the run records, which no area covers.
- Models and efforts: every agent ran with the model and effort its definition gives (`standard` profile)
- Agent runs: `infra-developer` 2, `code-reviewer` 2. `critic` 0: the critique runs once per unit of work and ran in the earlier run.
- Review rounds: 2 of 3 (code review)
- Findings by severity: blocker 0, should fix 1, nit 2; notes for the caller 3 (all repeated from the earlier run)
- Findings by check: code review round 1: should fix 1, nit 1, notes 3 repeated; code review round 2: nit 1, notes 3 repeated
- Stops: none
- Architectural review: not in the pipeline, not run

## Carried from the earlier run

- The should-fix finding from the answer of `code-reviewer` to challenge 1 of the critic: "`.claude\skills\deliver\SKILL.md:76` against lines 48 and 139, with line 127." "when a change of work answers both a check's findings or challenges and a change of the specification, the text charges the later rounds to two different budgets." Fixed by `infra-developer` (run 1 of this run): "when changed work answers the findings or challenges of a check and a change of the specification together, the cycle belongs to that check and its rounds count against that check's budget." Round 1: "It is resolved. I traced the real run #53".
- Challenge 1 of the critic, which the earlier run had not sent to `infra-developer`: "the \"Run #53\" walk-through used the abstract case from the spec, not the real run, and the real run gets two different answers from the text". Changed by `infra-developer` (run 1 of this run): "I traced the record in `docs/runs/2026-12-04-issue-53-pipeline-labels.md` against the new text. [...] The precedence rule settles it." `infra-developer` also wrote: "Under this text, run #53 is not \"given an extra round\". The critique's own round takes one of the three, so the cycle has two rounds." Code review round 1 traced the same run as: "Code rounds 2 and 3 count as critique 1 and 2 of 3 (2 and 3 if the critic's run counts, see note 2)". The difference is note 2 below, which is for the owner.

## Findings

### Round 1, code review (verdict: changes requested)

1. Should fix 1 (new). "`.claude\skills\deliver\SKILL.md:77` and `:49` (last sentence), read against `:48` and `:52`." "the new text handles one change that answers a check's findings and a specification change at the same time. It does not handle a change made only for the specification while a fix cycle is still open and its findings are not yet confirmed." "The code review approves in round 3, so the code budget is 3 of 3. Security round 1 requests changes (security 1 of 3), which opens a security cycle. [...] The user changes the specification, and the work is changed again only for that change. The next code review round now has two readings". "**Breaks:** epic #84 rule 4 [...] and the Goal of #87". Fixed by `infra-developer` (run 2): "A change of the specification neither ends a fix cycle nor moves it. [...] When a fix cycle is open, work changed only for the specification stays in that cycle."; round 2: "resolved".
2. Nit 1 (new). "`SKILL.md:77`, in \"except when the change also answers the findings or challenges of a check, which the cycle of that check takes (see Review rounds), and the critique, which runs once per unit of work, runs again only if it has not run yet.\"" "the sentence holds three rules and is hard to parse." Fixed by `infra-developer` (run 2): "I split the sentence [...] into one sentence and two sub-bullets."; round 2: "resolved".
3. Notes for the caller, all repeated from the earlier run: the three notes quoted under round 2. Open, for the owner.

### Round 2, code review (verdict: approve)

1. Nit 1 (new). "`.claude/skills/deliver/SKILL.md:49`, the second sentence: \"When changed work answers the findings or challenges of a check, with or without a change of the specification, the cycle belongs to that check.\"" "\"Or without\" makes this sentence cover any changed work, not only work tied to a change of the specification. Taken alone, it says that a fix made inside a security cycle in answer to the code review's findings gives the cycle to the code review. Lines 48 [...], 130 [...] and 143 [...] all say the opposite, and say it explicitly. So the \"A further round inside a cycle\" case of How to verify still gives the security budget." "**Possible fix:** limit the sentence to the case without an open cycle, or add \"or continues the open one, as above\"." Open.
2. Notes for the caller, all repeated:
   1. "**A round in no cycle whose own budget is used up** [...] Line 79 now says a round that belongs to no cycle counts against the budget of its own review. Line 52 still says only \"A round runs only when the budget of the cycle it belongs to has a round left\". Case: the specification changes with no cycle open, and the review's own budget is used up. Nothing says whether the round runs or the delivery stops. The owner settles this."
   2. "**Is the critic's single run a round** [...] Line 47 and epic rule 4 do not say whether the one run of the critic counts as a round against the budget of the critique."
   3. "**A budget of 2 with a security review** [...] Under `light` (2 rounds, `docs/project/delivery-policy.md:68`) with a security review, a security finding gets no second security round under rule 4. Only the owner can change this."

## Repeated runs

- `infra-developer` run 1: to fix the should-fix finding that the earlier run left open and to answer challenge 1 of the critic.
- `infra-developer` run 2: to fix the should-fix finding and the nit of code review round 1.
- `code-reviewer` round 2: full review after `infra-developer` run 2.

## Disagreements

- None.

## Points `infra-developer` left for the caller

- Run 2: "Whether, after a change of the specification with no open cycle, a review whose own budget is used up runs again or the delivery stops. The text now says such a round counts against the budget of its own review. It does not say whether the round may run."
- The points of the earlier run stand: a finding stays open until the review that reported it approves again; the first round of a review after the cycle of another check counts against its own budget.

## Open at the end

- Nit 1 of code review round 2, at `.claude/skills/deliver/SKILL.md:49`.
- For the owner: the three notes of code review round 2, and the points `infra-developer` left for the caller.
- The critique did not run on the final text: it ran once, in the earlier run, on the text before the last three changes of `infra-developer`.
- The text was checked by walk-through only. It was not used in a delivery: this run followed the skill as the main branch has it.
- Verification, by `code-reviewer` in round 2: `pnpm test`, `pnpm typecheck` and `pnpm build` exited 0 (Turbo cache), and `prettier --check` passed on the changed file. Every walk-through case of "How to verify" gave the stated result.
