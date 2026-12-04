# Run: issue #53, compose the delivery pipeline from labels that describe the task

- Unit of work: the whole of GitHub issue #53 of `Metanart/ork`, "Compose the delivery pipeline from labels that describe the task", with its comments. A repeated run: an earlier run of this unit of work was interrupted before any review and left uncommitted changes in 14 files and no run record.
- Kind: Infrastructure (label `infrastructure`)
- Route: infrastructure (`infra-developer`)
- Specification: GitHub issue #53 of `Metanart/ork`, with its comments
- Date: 2026-12-04
- Outcome: review limit reached
- Delivery labels: `delivery:pr-review`, no `owner:approved`; delivered on the owner's direct instruction, as the caller stated in the task
- Agent runs: `infra-developer` 3, `code-reviewer` 4 (3 reviews and 1 answer to the critic's challenges), `critic` 1
- Review rounds: 3 (code review); the answer to the critic's challenges is not counted
- Findings by severity: blocker 0, should fix 3, nit 8, open question for the owner 1
- Findings by check: code review round 1: nit 2; code review answer to the critic: should fix 1, nit 2, open question 1; code review round 2: should fix 1, nit 1; code review round 3: should fix 1, nit 3
- Critic challenges: 4
- Stops: the third code review requested changes, so the run stopped at the review limit. No commit.

## Change of the specification during the run

After the critique, the caller reported that the specification changed: "the planner also assesses an issue that exists already (written by hand or created before the policy). It proposes the labels with their reasons, sets them only after the owner agrees, and comments on the issue which labels it set and why. Setting these labels for the first time, with the owner's agreement, keeps `owner:approved` (added to the Approval rule of the policy). The verification gained two items: the review checks the planner for this, and after the merge the planner assesses #38."

## Findings and challenges

### Round 1, code review (verdict: approve)

1. Nit. "`.claude/agents/delivery-manager.md:60`: step 1 says the architectural review runs \"Only when the pipeline has it\". Steps 6 and 7 (lines 82–83) say \"Only when the pipeline has it or the task asks for it\". [...] The wording is uneven, though, and step 1 read on its own leaves out an architectural review that the task asks for". Open (repeated in rounds 2 and 3).
2. Nit. "`.claude/agents/delivery-manager.md:26`: \"read the policy and the labels of the issue through the `gh` CLI\" can be read as reading the policy, which is a file, through `gh`. This is only wording." Open.

### Critique (verdict: challenged)

1. "The architectural review stops on \"does not fit\", but `architecture-reviewer` never returns that verdict. For `code-reviewer`; `infra-developer` answers on the wording." "It is not clear whether \"fits with changes\" stops the delivery. If it does, a nit stops every `full` delivery. If it does not, the work goes ahead on a spec the reviewer said needs changes." Led to a should-fix finding of `code-reviewer`; fixed by `infra-developer` in its run 2.
2. "The user's \"deliver despite the labels\" may override the missing-labels stop. For `code-reviewer`." Answered by `code-reviewer`: "the manager does not start. No agent runs, and the report names `size:`. The text supports this answer: `:26` is unconditional, and `:15` is scoped by `CLAUDE.md:66` to delivery labels." Led to a nit, open.
3. "Two labels of an \"exactly one\" family, and an epic with no `kind:` label, are not covered. For `code-reviewer`; it may need the owner because the spec is silent too." Answered by `code-reviewer`: "The gaps are in the specification." Led to a specification-level nit and an open question for the owner, both open.
4. "The label descriptions restate the policy, which the spec calls the only place for label meanings. For `infra-developer`." `infra-developer`: "I accept the challenge. [...] the new descriptions name the family and point to the policy section." Changed in its run 2.

### Answer of `code-reviewer` to the critic's challenges (verdict changed to changes requested)

1. Should fix. "`delivery-manager.md:60` and `:81`. Neither says which verdict of `architecture-reviewer` stops the delivery, or whether nits block." Fixed by `infra-developer` (run 2); the round 2 review: "lines 60 and 81 now say that only **fits** lets the work start, that nits are passed on in the report, and that **fits with changes** or **needs redesign** stops the work."
2. Nit. "`delivery-manager.md:26`. It does not say that an instruction in the task cannot replace missing labels." Open.
3. Nit (specification level, for the owner). "`delivery-policy.md:11` and `:18`. The `kind:` row says \"exactly one\", but an epic carries no `kind:`." "The developer should not make this change without an edit of the issue." Open.
4. Open question for the owner, before the merge. "what a doubled label of an exactly-one family means (`delivery-policy.md:9-18` and `:87-89`)." "should a doubled label of an exactly-one family take the strictest value, or count as not assessed so that the delivery does not start?" Open.

### Round 2, code review (verdict: changes requested)

1. Should fix. "The planner's own structure does not support the new \"assess an issue that exists already\" mode." "`.claude/skills/planner/SKILL.md`, lines 4, 7, 17 and 38. Line 78 is related." "make the assessment its own entry point. That means the argument hint, the Scale section (or a statement that an assessment needs no scale) and the intro. It should also say that an assessment does not rewrite the specification and reports the proposed labels, not a draft." Fixed by `infra-developer` (run 3); the round 3 review: "The previous finding is fixed: the planner now treats an assessment as a separate way to start a run."
2. Nit. "`.claude/agents/delivery-manager.md:60`. [...] step 1 says \"Only when the pipeline has it\". Steps 6 and 7 (lines 82–83) say \"Only when the pipeline has it or the task asks for it\"." Open.

### Round 3, code review (verdict: changes requested)

1. Should fix. "The planner's assessment forbids removing `owner:approved`, but the policy says some label changes remove it." "`.claude/skills/planner/SKILL.md:47`, which says \"Never set a label that stands for the user's approval, and do not remove one.\"" "`docs/project/delivery-policy.md:97` (Approval) says: \"A change … that lowers it removes `owner:approved`, as a change of the specification does.\"" "Possible fix: drop \"and do not remove one\", or defer to the project's rules for when the approval label is removed." Open.
2. Nit. "`.claude/skills/planner/SKILL.md:3`: the \"Use when …\" sentence of the description still lists only \"plan, specify or break down\". It does not mention a request to assess an issue or set its labels". Open.
3. Nit. "`.claude/skills/planner/SKILL.md:41-43`: line 41 makes an assessment also happen \"besides the change\". Line 43 then says an assessment does \"not run the steps of the process above\" and leaves the issue body alone. In that combined case the change does both, so line 43 reads as contradicting line 41 unless it is taken to cover only the labelling part." Open.
4. Nit. "`.claude/agents/delivery-manager.md:60`: step 1 says \"Only when the pipeline has it\", while steps 6 and 7 say \"when the pipeline has it or the task asks for it\"." Open.

## Repeated runs

- `infra-developer` run 2: the change of the specification (planner assessment, Approval rule), the should-fix finding of `code-reviewer` from its answer to challenge 1, and challenge 4 of the critic.
- `infra-developer` run 3: the should-fix finding of code review round 2.
- `code-reviewer` run 2: answer to challenges 1 to 3 of the critic; not a review.
- `code-reviewer` runs 3 and 4: full reviews after the changed work.

## Points left open by the agents

- `infra-developer`, run 2: "the specification does not say whether a **fits with changes** verdict that has only nits should stop a delivery. I applied the literal reading, so it stops. [...] If the owner wants it to proceed, that is a change of the specification (and of those two lines)."
- `infra-developer`, run 2: "The renamed labels keep their current descriptions and colors."
- `infra-developer`, run 3: "the specification does not say what to do when a user disagrees with a proposed label. I did not add a rule for it."

## Disagreements

None between agents. Challenge 4 was accepted by `infra-developer`; challenges 1 to 3 were answered by `code-reviewer`.

## Open at the end

- Should fix, round 3: `.claude/skills/planner/SKILL.md:47` against `docs/project/delivery-policy.md:97`.
- Nits: `delivery-manager.md:60` (step 1 wording), `delivery-manager.md:26` (policy read "through the `gh` CLI"; no statement that a task instruction cannot replace missing labels), `SKILL.md:3`, `SKILL.md:41-43`, and the specification-level nit on `delivery-policy.md:11` and `:18`.
- Open question for the owner: the meaning of a doubled label of an exactly-one family.
- The checks the specification puts after the merge.
