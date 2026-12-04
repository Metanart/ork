# Run: issue #93, move the delivery manager into the `deliver` skill, which also runs the workspace of the delivery

- Unit of work: the whole of GitHub issue #93 of `Metanart/ork`, "Move the delivery manager into the `deliver` skill, which also runs the workspace of the delivery", a sub-issue of epic #84, carrying out ADR 0023
- Kind: Infrastructure (label `kind:infrastructure`)
- Route: infrastructure (`infra-developer`)
- Specification: GitHub issue #93 of `Metanart/ork` (no comments), with epic #84 and `docs/decisions/0023-delivery-manager-is-a-skill.md` for context
- Date: 2026-12-04
- Outcome: review limit reached. Code review round 3 of 3 requested changes (1 blocker, 3 should fix). Nothing was committed.
- Labels: `kind:infrastructure`, `size:m`, `risk:medium`, `area:agents`, `area:claude`, `area:process`, `delivery:pr-review`, `agent:working`. No `owner:approved`; delivered on the owner's direct instruction, as the caller stated in the task.
- Profile: `standard` (`size:m` and `risk:medium`; `area:agents`, `area:claude` and `area:process` require at least `standard`): no step before the work, critique after the code review, 3 review rounds
- Raises: none. The diff touches `.claude/skills/**` and `.claude/agents/**` (`area:agents`), `CLAUDE.md` (`area:claude`) and `docs/project/**` (`area:process`), all named by the labels; no stricter size, risk or concern was found.
- Models and efforts: every agent ran with the model and effort its definition gives (`standard` profile)
- Agent runs: `infra-developer` 3, `code-reviewer` 3, `critic` 1
- Review rounds: 3 of 3 (code review)
- Findings by severity: blocker 1, should fix 5, nit 9 (round-1 nit 4 was repeated as round-2 N1 and raised to should fix as round-3 S3; counted once, as should fix)
- Findings by check: code review round 1: should fix 2, nit 3; code review round 2: nit 4 new (N2 to N5), 1 repeated (N1); code review round 3: blocker 1, should fix 3 (S3 raised from N1), nit 2 new (N6, N7), 4 repeated (N2 to N5); critique: 5 challenges
- Stops: after code review round 3, at the review limit, with B1, S1, S2 and S3 open

## Findings

### Round 1, code review (verdict: changes requested)

1. Should fix. "**The skill contradicts itself about which stops end the run.** Files: `.claude/skills/deliver/SKILL.md:54` against `:83` and `:93`, and the stops that are not given a kind at `:42`, `:45`, `:88`, `:98` and `:153`." "Line 54 puts \"a disagreement between agents that stands\" and \"work that needs a route that does not exist\" in the kind \"a stop that ends the run\" [...] Two process steps say the opposite." "For each of these the text does not say whether to set the waiting label and ask, or to end the run." "This breaks issue #93, Scope, \"When the delivery needs the owner's answer\" and \"When the delivery stops\", and the walk-through case \"A stop on a contradiction in the specification\"." Fixed by `infra-developer` (run 2); round 2: "**Which stops end the run: resolved.**"
2. Should fix. "**The briefs do not tell the subagents which worktree to work in.** Files: `SKILL.md:47` and `:60-64`." "Line 47 says \"The agents you start work there too\". But the list of what every brief states (`:62-64`) holds only the specification, the unit of work and the repeat note." "This breaks issue #93, Scope, \"The workspace of the delivery ... Before any agent runs: the worktree\". It also breaks the `CLAUDE.md` Worktrees rule \"Change files only inside that worktree\"." Fixed by `infra-developer` (run 2); round 2: "**Briefs do not name the worktree: resolved.**"
3. Nit. "`SKILL.md:110` and `:121`: the stricter labels are set in step 5, before the pull request exists, \"on the pull request once it exists\". Step 10.3, which opens the pull request, says only \"the labels the project's instructions call for\" and does not name the labels raised in step 5." Fixed by `infra-developer` (run 2); round 2: "resolved".
4. Nit. "`SKILL.md:26`: the policy is now read \"from the document\" before the worktree exists. The old text said \"from the document in the working tree\". That makes it the session's checkout, which may be behind the current main branch that the worktree is created from." `infra-developer` (run 2): "**Nit 4, partly addressed:** I restored \"from the document in the working tree\". [...] Making the skill re-read the policy from the worktree would add behavior the issue does not specify, so I left it for you to decide." Repeated as round-2 N1, raised to should fix as round-3 S3. Open.
5. Nit. "`SKILL.md:25`: \"A work that already carries the label…\" should be \"Work that already carries…\"." Fixed by `infra-developer` (run 2); round 2: "resolved".

### Round 2, code review (verdict: approve)

- N1 (repeated from round-1 nit 4). "`.claude/skills/deliver/SKILL.md:26` against `:42` [...] Before the worktree exists, \"the working tree\" is the session's checkout. [...] So the pipeline can be composed from an older policy than the one the branch starts from. When a worktree from an earlier run exists, it is also unclear which tree is meant." Raised to should fix in round 3 (S3). Open.
- N2. "`SKILL.md:120` against `:122`. Step 10.1 runs before the pull request exists. It says to lower the level \"once it exists, on the pull request, and say in the pull request which condition failed\". Step 10.3 carries the lowered level over [...] It does not mention the statement of which condition failed." Repeated in round 3. Open.
- N3. "`SKILL.md:42-45`, order of the steps. The check of an existing worktree (step 4, \"look at it before starting\") comes after installing dependencies (step 2) and adding the taken label (step 3)." Repeated in round 3. Open.
- N4. "`SKILL.md:34, 71, 89, 102, 115, 116`. These lines still speak of \"the task\" [...] A skill gets arguments and a conversation (:17), and \"the task\" is not defined anywhere." Repeated in round 3. Open.
- N5. "`SKILL.md:44, :53, :111` act \"on the issue\" without a condition, while `:122` handles \"When the work has an issue\". The policy (`docs/project/delivery-policy.md:94`) and `CLAUDE.md` allow work with no issue on the owner's direct instruction. The label and comment steps do not say what to do then." Repeated in round 3. Open.

### Critique (verdict: challenged)

1. "**A pull request could be merged on an approval of an earlier version.** Addressed to: `code-reviewer`. Where: `.claude/skills/deliver/SKILL.md:150` [...], `:123` [...], `:122` (\"Open it\"), `:42` (reuse an existing worktree and branch)." "nothing in step 10.4 then checks that the approval was given after the last push." "Take a rework run on an open pull request that already carries `owner:approved`. [...] The run would: at step 10.3, try to open a second pull request for the branch; at step 10.4, merge code the owner never approved; only report the stale label afterwards." Answered by `code-reviewer` (round 3): "It holds, and it changes my verdict: blocker B1 and should-fix S1." Open.
2. "**After a redesign verdict, the work can start without a \"fits\" verdict.** Addressed to: `code-reviewer`; `infra-developer` answers what `:89` means." "No text runs `architecture-reviewer` again on the changed specification. So the work can start without any **fits** verdict." Changed by `infra-developer` (run 3): "Step 1 (`:89`): [...] I added that the work starts only on a **fits** verdict given on the specification as it stands now." Answered by `code-reviewer` (round 3): "The challenge as stated is settled by the round-3 change. A related gap remains (S2)."
3. "**The policy is read from the session's checkout, not the delivery branch, and the review rated this a nit.** Addressed to: `code-reviewer`." "The pipeline, and so which review steps run, would come from that document. This is a change of meaning, not a nit." Answered by `code-reviewer` (round 3): "It holds, and the severity rises: N1 becomes should-fix S3." Open.
4. "**The rule on the \"taken\" label was reversed, and no one reviewed it.** Addressed to: `code-reviewer`. Where: `SKILL.md:25`." "The old agent said the opposite: \"A label that marks the work as taken was set by your caller and does not stop you.\"" Answered by `code-reviewer` (round 3): "It does not change the verdict. I add nit N7." "The old sentence [...] rested on the caller model, which ADR 0023 removes. [...] `:25` implements exactly that."
5. "**The walk-through case \"the skill is listed\" was never checked, yet the review approved.** Addressed to: `infra-developer` (to run the check); `code-reviewer` (approved without it)." "I parsed the frontmatter with a strict YAML parser (`yaml@2.9.1` [...]). It fails at line 3, column 14, on the unquoted `: `". Changed by `infra-developer` (run 3): "I rewrote that phrase in the description, at `:3`"; "I started `claude -p` in the worktree to list the skills. It failed with \"Failed to authenticate: OAuth session expired and could not be refreshed\"." Answered by `code-reviewer` (round 3): "The challenge on the evidence holds. The criterion is still open, and the remaining step is for the owner." Open.

### Round 3, code review (verdict: changes requested)

- B1, blocker. "**The skill can merge code the owner never approved.** `.claude/skills/deliver/SKILL.md:123` (with `:150` and `:42`)." "A pull request at the level that leaves the merge to the owner is merged \"after the owner added the label of approval to the pull request\". Nothing requires that approval to come after the last push." "`:150` forbids removing the label, which is correct under the issue. So the stale label stays on the pull request, `:123` treats it as permission, and the removal is only reported afterwards." "I read the ruleset of `main` [...]: `required_approving_review_count: 0`, with only the `Checks` status check required." "**A fix that fits the constraints.** At `:123`, merge only when the approval was added after the last change of the code. Otherwise do not merge, and report the removal for the owner." Open.
- S1, should fix. "**Step 10.3 does not handle a pull request that already exists.** `SKILL.md:122`, and the \"once it exists\" at `:111` and `:120`." "`:122` still says \"Open it\" with no condition. [...] the skill gives no step for the pull request that exists: its description is not updated; the labels raised in step 5 and the lowered level from step 10.1 are not set on it; an `owner:rework` label and its reason, if they are on the pull request, are never read." "This breaks the workspace part of the issue (\"set on the issue and the pull request\") for this case." Open.
- S2, should fix. "**After the specification changes mid-delivery, the done work is never reviewed again.** `SKILL.md:53` with `:113`." "At `:113`, though, the stop happens after the code review has approved. `:53` then says \"continue … with the state you have\" [...] Nothing sends the work back through the route and steps 3 to 4." "The issue requires the steps to keep \"the same meaning\"." "The same gap exists for any stop that changes the specification after a review has approved." Open.
- S3, should fix (round-2 N1 raised). "`SKILL.md:26` against `:42`: the pipeline is composed from the session's checkout, not from the main branch the delivery starts from." "The old agent read the policy from the branch prepared from `origin/main`, so this changes the meaning. That breaks the issue's \"same meaning\" requirement." "**A fix that fits the constraints.** Reading the policy from the fetched main branch creates no worktree, branch or label." Open.
- N2 to N5 (repeated): as in round 2. Open.
- N6, nit. "`SKILL.md:53`. When the user changes the specification during a waiting stop, `CLAUDE.md` says `owner:approved` no longer covers it (\"removes the label and waits\"). The skill continues without saying so or reporting it for the owner." Open.
- N7, nit. "`SKILL.md:25`. It is unclear whether a session started by another agent can use the exception \"unless the user states in this session\". In such a session the \"user\" is the starting agent's prompt, and the same paragraph excludes \"a message of another agent\"." Open.

## Repeated runs

- `infra-developer` run 2: to fix the two should-fix findings of code review round 1.
- `infra-developer` run 3: to answer critique challenges 2 and 5.
- `code-reviewer` round 2: full review after `infra-developer` run 2.
- `code-reviewer` round 3: full review after `infra-developer` changed the work in run 3, which also answered critique challenges 1 to 5 addressed to it.

## Disagreements

- `infra-developer` and code review round 1 on nit 4: `infra-developer` declined a full fix because it "would add behavior the issue does not specify"; the critique (challenge 3) and code review round 3 (S3) rated it a change of meaning. Open at the review limit.

## Points `infra-developer` left for the caller

- Run 1: "**Removing `owner:` labels.** The issue and ADR 0023 say the skill never adds or removes `owner:` labels. `CLAUDE.md` says an agent removes `owner:approved` when the specification, the delivery level or the pull request code changed after approval, and removes both labels after `owner:rework`. I followed the issue [...] The conflict is in the project's text, so please confirm."
- Run 1: "**The run-record default.** The old agent defaulted to `docs/runs/`, which breaks \"no paths of this project\". I wrote \"a `runs` folder of the project's documentation\" instead."
- Run 3: "**Waiving the verdict.** Nothing says whether the user may let the work start without **fits**. The skill makes no waiver."
- Run 3: "**Specification changed after the work has started.** At `:113` the pre-work step runs after the work. Nothing says whether the work already done must be redone when the specification changes there. I did not decide it."

## Open at the end

- B1, S1, S2, S3 (blocking), and nits N2 to N7.
- "The skill is listed" walk-through case: not observed; `claude -p` failed on authentication in both attempts.
- The conflict between the issue's "never adds or removes `owner:` labels" and the `CLAUDE.md` rules on removing `owner:approved`, behind B1 and N6.
- Verification: `pnpm test`, `pnpm typecheck` and `pnpm build` passed (Turbo cache), and `prettier --check` passed on the three changed files.

## After the run

- The owner answered the four questions, and #93 was edited: [comment](https://github.com/Metanart/ork/issues/93). The owner's answers are recorded in ADR 0024 (#94) and in the issue.
- A second run of `delivery-manager` started from the uncommitted work. The owner stopped it while `infra-developer` was editing, because the delivery took too long. That run reviewed nothing and wrote no record.
- The parent session finished the unit of work by hand. It checked `.claude/skills/deliver/SKILL.md` against every case of "How to verify" in #93: B1 (step 10.4), S1 (step 10.3), S2 ("Stops"), S3 ("Before anything is created", step 2), the waiver of the architectural verdict (process step 1), and `docs/runs/` as the default place for run records. No independent review ran on the final text.
- "The skill is listed" was not observed.
