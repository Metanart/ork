# Run: issue #87, charge each review round to the check that caused it

- Unit of work: the whole of GitHub issue #87 of `Metanart/ork`, "Charge each review round to the check that caused it", a sub-issue of epic #84
- Kind: Infrastructure (label `kind:infrastructure`)
- Route: infrastructure (`infra-developer`)
- Specification: GitHub issue #87 of `Metanart/ork` with its comment, and epic #84 with its Rules section (rule 4)
- Date: 2026-12-04
- Outcome: review limit reached. The code review approved in round 3 of 3; its answer to the challenge of the critic then changed the verdict to changes requested (1 should fix), and no code review round was left to review a fix. Nothing was committed.
- Labels: `kind:infrastructure`, `size:s`, `risk:low`, `area:agents`, `delivery:pr-review`, `owner:approved`, `agent:working`
- Profile: `standard` (`size:s` and `risk:low` give `light`; `area:agents` requires at least `standard`): no step before the work, critique after the code review, 3 review rounds
- Raises: none. The diff touches only `.claude/skills/deliver/SKILL.md` (`area:agents`), which the labels name; no stricter size, risk or concern was found.
- Models and efforts: every agent ran with the model and effort its definition gives (`standard` profile)
- Agent runs: `infra-developer` 3, `code-reviewer` 4 (3 review rounds and 1 answer to a challenge), `critic` 1
- Review rounds: 3 of 3 (code review). The answer of `code-reviewer` to the challenge is not a round.
- Findings by severity: blocker 0, should fix 4, nit 2; notes for the caller 3
- Findings by check: code review round 1: should fix 2, nit 1, note 1; code review round 2: should fix 1, nit 1 (turned into a note in round 3), note 1 repeated; code review round 3: none, notes 3 (all repeated); critique: 1 challenge; answer of `code-reviewer` to the challenge: should fix 1
- Stops:
  - Before the run, in the check of the labels: `owner:approved` on #87 was added at 2026-12-04T02:00:05Z and the body of the issue was last edited at 02:36:19Z. Nothing was created. Ended when the label was removed and added again on the issue at 19:48:18Z and 19:48:21Z.
  - After the answer of `code-reviewer` to the challenge of the critic, at the review limit, with 1 should fix open.
- Architectural review: not in the pipeline, not run

## Findings

### Round 1, code review (verdict: changes requested)

1. Should fix 1. "**the run stalls when a cycle's budget runs out before the review that opened the cycle can approve again** [...] `.claude\skills\deliver\SKILL.md:51`, together with lines 50, 140, 141 and 143." "Security round 1 requests changes. It counts against the security budget: 1 of 3 used. [...] A code review round requests changes: security 2 of 3. [...] A code review round approves: security 3 of 3." "Line 51 says \"A round runs only when the budget it counts against has a round left\". The security budget has none left, so it cannot run." "The result is no stop, no delivery, and no rule that applies." "**It always happens under the `light` profile.**" Fixed by `infra-developer` (run 2): "a finding stays open until the review that reported it approves a round that ran after the fixes"; round 2: "resolved".
2. Should fix 2. "**the Run #53 path still points at the code review budget** [...] `SKILL.md:139` (\"If its answer changes the verdict to changes requested, go on from step 4\"), with line 127 and line 49." "Line 139 ties the fix cycle to the critique only in the branch where \"that agent ... changes its work\". The answer branch just says \"go on from step 4\" and does not name whose cycle starts." "If the code review approved in its last round (3 of 3, the same position as run #31), a reader can stop at the review limit right there." Fixed by `infra-developer` (run 2): "when the code review's answer to a challenge changes its verdict to changes requested, that now starts a fix cycle that belongs to the critique"; round 2: "resolved".
3. Nit. "`SKILL.md:42` (\"The limit of review rounds is the size of each budget; ...\") says the same thing as line 46". Fixed by `infra-developer` (run 2): "removed the pointer bullet from Pipeline"; round 2: "resolved".
4. Note for the caller. "`SKILL.md:48` says \"The first round of each review counts against its own budget\". Epic rule 4 uses the same words. Neither says whether the single run of the critic is a round charged to the critique budget. That decides whether a critique cycle has 2 or 3 rounds." "Under rule 4, a budget of 2 never leaves room for a security re-review [...] Only the user can change that, through the policy limits or the rule; the unit of work cannot." Open, for the owner.

### Round 2, code review (verdict: changes requested)

1. Should fix (new). "**a critique cycle that ends on its last round stops at the review limit, but one that ends earlier goes on** [...] `SKILL.md:51`, the sentence \"That includes a cycle whose last round approved but whose owning check has not yet approved again\". Also line 141 [...] and line 49." "The critic never runs again (line 139: \"Do not run `critic` a second time\"), so a critique cycle's own points can never close, and the critique can never \"approve again\"." "Whether the delivery stops depends only on which round the approval lands in." Fixed by `infra-developer` (run 3): "the critique runs once and is not among the reviews that must approve again. Its challenges are closed by the change or by the answer, not by a later round of the critique"; round 3: "resolved".
2. Nit (new). "**rework after a change of the specification has no rule when a budget is used up** [...] `SKILL.md:76` and line 51." "the code review approved at 3/3, then the user changes the specification. The code review has to run again (line 76), but its budget is used up, and no rule says whether it runs or the delivery stops. The old text had a similar gap, so this is minor." Not changed by `infra-developer` (run 3): "Adding either \"it runs\" or \"the delivery stops\" would be a decision the specification does not make. [...] The owner needs to settle this." Round 3: "I now count it as a note for the caller, not a finding." Open, for the owner.
3. Note for the caller (repeated from round 1): the single run of the critic and the budget of the critique; a budget of 2 with the security review. Open, for the owner.

### Round 3, code review (verdict: approve)

- Findings: "None. No blocker, no should-fix and no nit is open."
- Notes for the caller, all repeated:
  1. "At line 76, after a change of the specification, nothing says whether a review whose own budget is used up runs again or the delivery stops. The owner settles this, in #87 or in a later unit."
  2. "Epic rule 4 has the same wording as line 47. It does not say whether the critic's single run is itself a round charged to the critique's budget."
  3. "Under `light` (2 rounds) with `concern:security`, a security finding never gets a second security round. The run now stops at the review limit reliably, but the goal of #87 (\"can always have its findings fixed and reviewed again\") cannot be met with a budget of 2 under rule 4. Only the user can change that, through the policy limits or the rule."

### Critique (verdict: challenged)

1. "**the \"Run #53\" walk-through used the abstract case from the spec, not the real run, and the real run gets two different answers from the text**" Addressed to: `code-reviewer` and `infra-developer`. "The lines involved are `.claude\skills\deliver\SKILL.md` lines 48, 76, 127 and 139." "**Lines 48 and 139:** a verdict changed by the answer to a challenge starts a fix cycle that belongs to the critique. Rounds 2 and 3 then count as critique 1/3 and 2/3, so a third fix round is still available." "**Line 76:** after a specification change, \"each review round counts against the budget of its own review\". Rounds 2 and 3 then count as code 2/3 and 3/3, and the run stops exactly where it did." "No sentence says which rule wins when the work changed for both reasons at once."
   - Answered by `code-reviewer`: "the challenge holds, and my round 3 verdict changes to **changes requested**". "In round 3 I checked only the abstract case in #87 [...] I did not replay the real run."
   - Not sent to `infra-developer`: the run stopped at the review limit first.

### Answer of `code-reviewer` to the challenge (verdict: changes requested, changed from approve)

- Should fix (new). "`.claude\skills\deliver\SKILL.md:76` against lines 48 and 139, with line 127." "when a change of work answers both a check's findings or challenges and a change of the specification, the text charges the later rounds to two different budgets. In run #53 one reading gives one more fix round and the other stops the run at code round 3." "**Breaks:** the \"Run #53\" case in How to verify of #87 [...] Also epic rule 4". "**Possible fix:** say, in line 76 or under Review rounds, that when changed work also answers the findings or challenges of a check, the cycle belongs to that check and its rounds count against that check's budget. The \"budget of its own review\" rule then covers only work that changed because the specification changed and for no other reason." "**This is not a gap the user has to settle**". Open.

## Repeated runs

- `infra-developer` run 2: to fix the two should-fix findings and the nit of code review round 1.
- `infra-developer` run 3: to fix the should-fix finding and the nit of code review round 2.
- `code-reviewer` round 2: full review after `infra-developer` run 2.
- `code-reviewer` round 3: full review after `infra-developer` run 3.
- `code-reviewer` run 4: the answer to challenge 1 of the critic, not a review.

## Disagreements

- None that stands. `infra-developer` left the round-2 nit unchanged, and `code-reviewer` agreed in round 3: "`infra-developer`'s reasoning holds."

## Points `infra-developer` left for the caller

- Run 1: "A review that runs for the first time after another check's cycle has ended counts against its own budget. This follows rule 4 [...]. Rule 4 does not say it, so I made it explicit."
- Run 1: "A round requested by the user's change of the specification has no causing check. I charged it to the budget of its own review."
- Run 2: "Epic rule 4 stops the delivery when work a check sent back \"still has open findings\". The epic does not say when a fixed finding stops being open. I took \"open until the review that raised it approves again\", which is one of the two fixes the reviewer offered."

## Open at the end

- The should-fix finding from the answer of `code-reviewer` to the challenge: `.claude/skills/deliver/SKILL.md:76` against lines 48, 127 and 139. Not fixed, because no code review round was left to review the fix.
- Challenge 1 of the critic was not sent to `infra-developer`.
- For the owner: the three notes of code review round 3, and the three points `infra-developer` left for the caller.
- The work is uncommitted in the worktree, in the state that code review round 3 reviewed: only `.claude/skills/deliver/SKILL.md` is changed. No pull request was opened.
- Verification on that state, by `code-reviewer` in round 3: `pnpm test`, `pnpm typecheck` and `pnpm build` exited 0 (Turbo cache), and `prettier --check` passed on the changed file. The walk-through cases "Run #31", "A further round inside a cycle", "A used-up budget" and "Generic text" gave the stated result; "Run #53" is the open finding.
