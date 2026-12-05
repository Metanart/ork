# Findings by topic

What the guides and the repositories say on each topic that matters for a pipeline of three levels. Every statement names its source. The details are in the reports under [guides/](guides) and [repositories/](repositories). This document holds no proposals.

The three levels are described in the [README](README.md): level 0 is the epic, level 1 is the task, level 2 is the roles.

## The closest existing examples for each level

### Level 0, the epic

- [wayfinder](https://github.com/mattpocock/skills/blob/main/skills/engineering/wayfinder/SKILL.md) and [to-tickets](https://github.com/mattpocock/skills/blob/main/skills/engineering/to-tickets/SKILL.md) of `mattpocock/skills`: an epic as issues with blocking links.
- [blueprint](https://github.com/affaan-m/ECC/blob/main/skills/blueprint/SKILL.md) of ECC: steps the size of one pull request, each with its own brief.
- [slice.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-agent-po/references/slice.md) and [unattended.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-agent-dev/references/unattended.md) of BMAD: slicing an epic into stories, and a supervision loop of 40 lines.
- [captain.md](https://github.com/garrytan/gstack/blob/main/crew/docs/captain.md) of `gstack`: a controller that runs parallel lanes and merges them.
- The `autonomous` and `manager` workflows of `gsd-core`: they run all the phases of a milestone.

What they lack: no repository has one agent that both plans an epic and leads its delivery through an issue tracker. `gsd-core` is the closest, but it keeps its state in its own files.

### Level 1, the task

- [subagent-driven-development](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/SKILL.md) of `superpowers`: a manager with the right to decide.
- [executing-plans](https://github.com/obra/superpowers/blob/main/skills/executing-plans/SKILL.md) of `superpowers`: the session does the work itself and gets one review.
- [bmad-build](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/skills/method/bmad-build/customize.toml) of BMAD: it chooses between doing the work itself and delegating.
- [orch-pipeline](https://github.com/affaan-m/ECC/blob/main/skills/orch-pipeline/SKILL.md) of ECC: a size classifier and the phases each size skips.
- [implement-spec](https://github.com/mattpocock/skills/blob/main/skills/engineering/implement-spec/SKILL.md) of `mattpocock/skills`: a whole task manager in 42 lines.
- [feature-dev](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/feature-dev/commands/feature-dev.md) of Anthropic: seven phases in one session.

What they lack: nowhere does the task manager write the specification itself. A separate step before it does.

### Level 2, the roles

- [implementer](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/implementer-prompt.md) and [task-reviewer](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/task-reviewer-prompt.md) of `superpowers`.
- [code-reviewer](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/feature-dev/agents/code-reviewer.md) (46 lines) and [patch-verifier](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/claude-security/agents/patch-verifier.md) of Anthropic.
- [code-reviewer](https://github.com/affaan-m/ECC/blob/main/agents/code-reviewer.md) of ECC.
- [verifier](https://github.com/Yeachan-Heo/oh-my-claudecode/blob/main/agents/verifier.md) of `oh-my-claudecode`.
- The executor, the verifier and the plan checker of `gsd-core`.

What they lack: none of the stronger sets has separate "coder" and "tester" roles. One implementer writes the tests and the code. Only the verifier is a separate role.

No repository has a ready stack of three levels.

## Who decides what

This is the topic where the sources gave the most exact rules.

### Rules that let the agent decide

- **`superpowers`, subagent-driven development.** "Rulings, not stalls": the manager decides conflicts, ambiguities, defects of the plan and overruns of a cap, with the specification as the binding authority. It stops in four cases only:
  - an irreversible or destructive operation;
  - a security-sensitive action;
  - a side effect outside the worktree (a merge, a push, a publication);
  - a plan where "every path forward is a guess".

  An implementer escalates to the manager, never to the person. In the planning skill a question goes to the person only when the answer "would change what gets built".

- **`gsd-core`, [autonomous-smart-discuss](https://github.com/open-gsd/gsd-core/blob/next/gsd-core/references/autonomous-smart-discuss.md).** Three classes of questions:
  - a reversible technical choice is decided alone and shown in one table "Decided autonomously";
  - a technical choice that is hard to reverse is asked with a recommendation;
  - a product or UX question is asked neutrally.

  When unsure, the choice is treated as hard to reverse. When unsure between technical and product, it is treated as product. A phase of pure infrastructure skips the discussion.

- **`gsd-core`, [planner-reversibility](https://github.com/open-gsd/gsd-core/blob/next/gsd-core/references/planner-reversibility.md).** Decisions are `reversible`, `costly` or `one-way`. Only `one-way` adds a checkpoint for the person. The file warns against "checkpoint fatigue".

- **`gsd-core`, the executor.** Four deviation rules. Rules 1 to 3 (bugs, missing critical functionality, blockers) are fixed without asking. Rule 4 (a new table, a new service layer, a switch of library, a breaking change of an API) stops for the person. There are three fix attempts per task, and findings out of scope go to `deferred-items.md`.

- **`gstack`, [autoplan](https://github.com/garrytan/gstack/blob/main/autoplan/SKILL.md).** Six principles for deciding (completeness; fix everything in a small blast radius; pragmatic; DRY; explicit over clever; bias toward action) and three classes:
  - **Mechanical**: decided silently.
  - **Taste** (close options, borderline scope, reviewers disagree): decided, then listed at the final gate.
  - **User Challenge** (both reviewers want to change the direction the user stated): never decided by the agent and never asked in the middle of a run. It becomes an item of the final gate.

  Other rules of `gstack`:
  - There is one gate at the end. It shows seven decisions per page, each with the default that was taken. The reply `rec` accepts everything. A reply that cannot be parsed is shown again, never guessed.
  - No restriction is added without a "concrete named harm".
  - "One-way doors" are always asked: destructive actions, forks of the architecture or the data model, additions of scope over a day, security choices.
  - The owner decides product and behaviour, spend over the cap, anything published outside the repository, thresholds and destructive actions. The controller decides the rest.
  - A spawned or unattended agent never asks. It takes the recommended option, and questions of consent become pending items.

- **`oh-my-claudecode`, [autopilot](https://github.com/Yeachan-Heo/oh-my-claudecode/blob/main/skills/autopilot/SKILL.md).** A guess is recorded as an assumption with its statement, its basis and its reversibility. A guess that passes the "ADR test" (hard to reverse, surprising, a real trade-off) goes to `decisions-pending.md` and is built only in its reversible direction. The completion report leads with the open assumptions.

- **`spec-kit`.** Hard caps:
  - `specify` guesses from context and records the guess under Assumptions. It leaves at most 3 `[NEEDS CLARIFICATION]` markers, only when the choice changes scope or UX, has several readings and has no reasonable default.
  - It lists what not to ask about: retention, performance targets, error handling, the method of authentication.
  - `clarify` asks at most 5 questions, one at a time, each with a recommended option that "yes" accepts. The rest is reported as Deferred.
  - Technical unknowns are settled by research of the agent, not by asking.

- **OpenSpec.** It asks only when the ambiguity would "materially affect scope, externally observable behavior, compatibility, or acceptance criteria". Otherwise it assumes and records. It checks the code before asking.

- **Anthropic, `claude-security`.** The agent asks only at the very start, while the user is present and the answer changes what runs. After that: "decide and proceed", with the assumption noted. Confirmations of cost are the fixed exception.

- **BMAD.** The rule goes by category, not by severity. The product owner agent gives its own pick only on slicing, ordering and the mechanics of the board, and "never on open product or UX decisions". Gaps in mechanics become `Assumption:` lines, gaps in the product become `Open question:` lines. Investigation comes before any question, and what is left goes into one numbered stop.

- **`addyosmani/agent-skills`, `/build`.** One approval of the plan. After it the agent stops only for a failing test with no obvious fix, a gap in the specification, or anything that `git revert` cannot undo. The specification template has a "Boundaries" section: Always, Ask first, Never.

- **`wshobson/agents`, `ship-mate`.** Named triggers of a halt: contradictory requirements, uncovered security or privacy, unclear criteria that affect the behaviour for the user, a change of scope, an external API contract, a schema that affects existing data, the model of authentication. Review findings map to who acts: Critical pauses for the person, Should Fix is resolved by the developer, Consider is only logged.

- **GitHub, on agents.md.** Boundaries in three tiers: "Always do", "Ask first", "Never do".

- **OpenAI, the practical guide.** A person steps in on two triggers: a failure threshold is exceeded (retries or actions), or the action is high-risk (irreversible or high-stakes). Each tool is rated low, medium or high risk by read or write, reversibility, permissions and financial impact.

- **Anthropic, Claude Code auto mode.** People accept 93% of permission prompts, which the post treats as approval fatigue. Actions go in three tiers: read-only tools pass, edits inside the project pass because version control makes them reviewable, everything else goes to a classifier. After 3 denials in a row or 20 in total the session stops and escalates to the person.

- **OpenAI, harness engineering.** People set priorities, turn feedback into acceptance criteria and validate outcomes. The agent escalates only when judgment is required. The post warns that this depends on the tooling of that repository.

### Counter-examples

- **Anthropic, `feature-dev`.** The person is asked in five of seven phases. Phase 3 requires explicit confirmation even when the user says to use the agent's judgement.
- **`mattpocock/skills`, `grilling`.** Finding facts is the agent's job, every decision is the user's. There is no cap on questions, on purpose.
- **`wshobson/agents`.** `conductor`, `full-stack-feature` and `tdd-cycle` require approval of the person at every phase and halt on any failure.
- **`gstack`, `/spec`.** It asks in rounds of 3 to 5 questions with gates that forbid going on.
- **OpenSpec, `update`.** It confirms every single edit with the user.
- **ECC and `claude-task-master`.** Neither has a rule that separates routine decisions from key ones.

### Where decisions are recorded

| Source              | Record                                                                                                                                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `superpowers`       | A ledger line `Ruling: <decided> — <why> — <what it costs if wrong>`, and a list "Rulings I made" in the final message. The ledger is deleted at the end.                                                                 |
| `gstack`            | A "Decision Audit Trail" table in the plan (phase, class, principle, rationale, rejected option), `decisions.jsonl`, and an Approvals table with the owner's exact words.                                                 |
| `gsd-core`          | `<phase>-CONTEXT.md` with numbered decisions and a reversibility rating, and `DISCUSSION-LOG.md`. Earlier files are read so that nothing is asked twice.                                                                  |
| `oh-my-claudecode`  | `decisions-pending.md`, handoff files with Decided, Rejected and Risks, and an ADR section at the end of a plan.                                                                                                          |
| BMAD                | An append-only `.memlog.md` per container and dated `Decision:` lines in the ticket. A suggestion declined in a `Decision:` line is not raised again.                                                                     |
| `spec-kit`          | The `## Clarifications` and Assumptions sections of the specification, and `research.md` with the decision, the rationale and the alternatives.                                                                           |
| `mattpocock/skills` | `docs/adr/`, the "Implementation Decisions" of the specification, the "Decisions so far" of the epic map. An ADR is offered only for a decision that is hard to reverse, surprising without context and a real trade-off. |
| OpenAI              | Execution plans checked into the repository, with progress and decision logs.                                                                                                                                             |

## The route by the size of the task

| Source                    | The rule                                                                                                                                                                                                                                               | Who classifies                                      |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| BMAD, `bmad-build`        | After planning it estimates the changed lines. 100 or fewer: the same session, a minimal plan, no approval stop, one quick reviewer. More: an approved plan, an implementer subagent, a review.                                                        | the agent                                           |
| `gsd-core`                | `fast`: inline, no subagents, only for 3 file edits or fewer, about a minute, no new dependencies. `quick`: planner and executor, with no research, plan check or verifier. The full loop for the rest. A plan of 2 tasks or fewer runs inline.        | the user or a router command                        |
| ECC, `orch-pipeline`      | Four tiers (trivial, small, standard, large) by files touched, a new dependency or contract, and design ambiguity. The highest signal wins. A security trigger or a public API forces at least standard. Trivial and small skip research and the plan. | the model, stated in one line the user can override |
| `gstack`                  | A diff under 50 lines gets no specialist reviewers, 50 to 300 lines gets only the reviewers matched by risk, more than 200 adds a red team, a diff of documentation only gets no review. Plan review has the kinds `fix`, `feature` and `full`.        | helper programs                                     |
| `oh-my-claudecode`        | Verification tiers: LIGHT (under 5 files, under 100 lines), STANDARD, THOROUGH (over 20 files, or security or architecture). A single unit is done directly, several units go to parallel executors.                                                   | the agent                                           |
| `addyosmani/agent-skills` | `/ship` skips the three reviewers only for 2 files or fewer, under 50 diff lines and no authentication, payments, data access or configuration.                                                                                                        | the agent                                           |
| `superpowers`             | A small change gets a short design document with no check by a reader. The design document and the plan are still required.                                                                                                                            | the agent, the person can override                  |
| `claude-task-master`      | A complexity score from 1 to 10 per task sets the number of subtasks. It changes the decomposition only, not the process.                                                                                                                              | the model scores, code decides                      |
| `spec-kit`                | No automatic sizing. A lean preset replaces the core commands with prompts of 19 to 23 lines.                                                                                                                                                          | the user                                            |
| OpenSpec                  | The design document is written only for a cross-cutting change, a new dependency, a change of the data model, or ambiguity. `skip_specs` covers a pure refactoring, tooling and documentation.                                                         | the agent                                           |
| Anthropic `feature-dev`   | No light path. The README tells the person not to use it for small fixes.                                                                                                                                                                              | the person                                          |
| Anthropic `code-review`   | A cheap model stops the review for closed, draft, trivial, automated or already reviewed pull requests.                                                                                                                                                | the model                                           |

Anthropic's post on the research system says the same about effort: a simple question gets one agent with 3 to 10 tool calls, and early versions wrongly started 50 subagents for simple questions.

## Limits of the review loop

| Source                          | The limit                                                                                                                     | At the limit                                                                                          |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `superpowers`                   | 5 rounds per task: rounds 1 to 3 resume the same implementer, rounds 4 and 5 use a fresh one on a stronger model              | the manager rules by itself, with no stop for the person                                              |
| `superpowers`, the final review | one fix subagent for all findings, one scoped re-review, no second wave                                                       | not applicable                                                                                        |
| `gstack`, ship                  | 2 rounds per pull request, counted across runs; round 2 reads only the new range                                              | it ships with open notes, or stops with the blocker named; "The cap approves nothing."                |
| `gstack`, `/review`             | 3 fix cycles                                                                                                                  | stop and report non-convergence                                                                       |
| `gsd-core`                      | 3 iterations, with an early exit when the number of issues does not fall                                                      | a question for the person                                                                             |
| Anthropic, `claude-security`    | exactly one round of revision                                                                                                 | a second objection declines the fix                                                                   |
| BMAD                            | 5 loopbacks at the level of the plan (from the report; a spot check did not confirm it)                                       | escalation, or a halt as non-convergence; real findings on a third pass point at a weak specification |
| `oh-my-claudecode`              | team fix loops 3; autopilot QA 5 cycles or the same error 3 times; validation 3 rounds; executor 3 attempts; `sdd` 2 attempts | stop and report, or escalate to the architect                                                         |
| `wshobson/agents`, `ship-mate`  | review 2 iterations, QA 2 iterations                                                                                          | an escalation flag and a pause                                                                        |
| ECC                             | none in `orch-pipeline`; `santa-method` caps fix and re-review at 3                                                           | escalation                                                                                            |
| `addyosmani/agent-skills`       | none in code review; `doubt-driven-development` caps a review with a fresh context at 3 cycles                                | not stated                                                                                            |
| `mattpocock/skills`             | one review of the whole branch and one implementer that fixes everything; no re-review is specified                           | not applicable                                                                                        |
| Anthropic `feature-dev`         | one round, then the user decides                                                                                              | not applicable                                                                                        |
| Addy Osmani, the post           | 8 iterations per teammate; 3 iterations on the same error                                                                     | the agent is killed and the work goes to a fresh one                                                  |
| Claude Code, the `Stop` hook    | 8 consecutive blocks by default                                                                                               | no further block                                                                                      |

What the studies say about such limits:

- **"Is Three the Magic Number?"** The first three or four repair iterations give most of the gain that can be reached, and the improvement drops close to zero after steps 5 to 7. The paper names no single number.
- **Contrast Security.** A loop that ran out of rounds looks the same as a loop that converged unless something measures it. The article names two signs of non-convergence: the number of blocking findings did not strictly fall between the last two rounds, or a finding was raised in two rounds in a row. In its example the reviewers agreed that the defect was real but named different fixes ("reject", "strip", "ignore").
- **"A Gated Spec-Driven Workflow".** Six re-reviews that followed a clean report still reported blocking findings. Re-reviews beyond one per artefact took 75.3% of the reviewer tokens in three projects. The paper proposes to leave the decision on a re-review to the user and to show the cost of each call. It marks this proposal as untested.
- **Google Cloud and Microsoft.** A loop needs an exit condition and a fallback when the cap is hit: an escalation to a person, or the best result with a warning.

## Filters on findings

- **Anthropic, [code-review](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/code-review/commands/code-review.md).** Each issue goes to a separate validator, and an issue that is not validated is dropped. A drop list names what is not reported: issues that existed before, issues a linter catches, pedantic nits, general concerns about quality or coverage, style, and issues that depend on inputs.
- **Anthropic, `feature-dev` and `pr-review-toolkit`.** A reviewer scores each finding from 0 to 100 and reports only 80 and above.
- **Anthropic, `claude-security`.** The verifier defaults to reject. It has to state three claims as CONFIDENT, NOT_CONFIDENT or UNSURE, with one line of evidence each.
- **ECC.** A finding is reported only at more than 80% confidence. A HIGH or CRITICAL finding needs a snippet, a failure scenario and the reason why the guards miss it, or it is demoted. A coded step removes duplicates across reviewers and sends each serious finding to an independent verifier.
- **BMAD.** Reviewers assign no severity. The orchestrator verifies each claim in the code, grades it, rejects the false ones, groups the rest by root cause and routes each group to `intent_gap`, `bad_plan`, `patch` or `defer`.
- **`superpowers`.** Findings are Critical, Important or Minor. A Minor finding never enters the loop and is recorded as deferred. A re-review is scoped to the findings and the diff of the fix.
- **`gstack`.** A finding blocks only if it would fail a test, break production, or lose data or secrets. A blocking finding needs four things: `path:line`, a verbatim quote, a reachable trigger, and the callers checked. A nit never earns another pass.
- **`oh-my-claudecode`.** Only CRITICAL and HIGH findings with high confidence block. The critic has a required self-audit that downgrades inflated findings.
- **`addyosmani/agent-skills`.** A change is approved when it "definitely improves overall code health". Zero findings is a valid result.
- **OpenCodeReview.** A separate reflector sees only the diff and can only remove comments. If its output cannot be parsed, all comments are kept.
- **Cognition.** The coder filters the findings of the reviewer with its wider context. The post calls this the key to preventing loops, disobeying the user and work out of scope.

One counter-example: a BMAD review lens sets a minimum number of findings and forbids an empty list.

## What the reviewer sees and does

- **Anthropic, the guide on multi-agent systems.** A verifier needs the artefact, clear success criteria and the tools to verify. It does not need the history of how the artefact was built. The named failure is the "early victory problem": the verifier runs one or two tests and declares success.
- **Cognition.** Review works best when coder and reviewer "do not share any context beforehand". The reviewer looks only at the diff.
- **`superpowers`.** One fresh reviewer per task gets three files: the brief, the report of the implementer and a diff package. It gives two verdicts (specification and quality) in one pass. It does not crawl the codebase and does not run the test suite again.
- **BMAD.** Reviewers with no context read the diff from a file. A quick review is one reviewer with the plan and the rules of the repository. A thorough review is four lenses.
- **`oh-my-claudecode`.** The verifier runs the commands itself and gives a status per acceptance criterion. "Never self-approve in the same active context".
- **`gsd-core`.** The verifier is adversarial and treats the summary of the executor as not evidence.
- **`mattpocock/skills`.** Two parallel subagents with a fresh context, one for standards and one for the specification, each under 400 words.
- **"A Gated Spec-Driven Workflow".** In 39 of 81 recorded reviewer prompts the orchestrator had added its own text, so the reviewer was independent in a little over half of the calls.
- **Anthropic, the harness post.** Out of the box the model is a poor QA agent: it found real issues and then talked itself into approving. Tuning it took several rounds of reading its logs.
- **"When Single Agent Is Enough".** One reviewer with 18 merged prompts did as well as 18 narrow reviewers or better, at about 30 times fewer tokens.

## Handoffs and state

- **Files, not conversation.** `superpowers`, BMAD, `gsd-core`, `gstack`, `oh-my-claudecode` and Anthropic's harness all pass work between agents through files. In `superpowers`, BMAD, `gsd-core` and `gstack` the paths are passed, not the contents.
- **A short status vocabulary.** `superpowers` and `gstack` both use DONE, DONE_WITH_CONCERNS, BLOCKED and NEEDS_CONTEXT.
- **A cap on the size of a report.** An implementer of `superpowers` returns at most 15 lines. A lane report of `gstack` stays under 250 words and opens with "Failed or skipped", "Unverified" and "Also changed". Anthropic gives 1,000 to 2,000 tokens as the usual size of a subagent summary.
- **A task brief with fixed fields.** `gstack`: Owns, Do not touch, Plan, Spend cap, Read, Done when. `wshobson/agents`: Objective, Owned Files, Requirements, Interface Contract, Acceptance Criteria, Out of Scope.
- **A frozen intent.** The plan file of BMAD holds a frozen intent block, a log of plan changes and a log of review triage.
- **An epic on the tracker.** `mattpocock/skills` keeps the epic as a map issue with child tickets and native blocking links. ECC has commands that keep the state of an epic in the body and labels of an issue. `spec-kit` has an extension that turns tasks into issues.
- **An epic in files.** `gsd-core` (`.planning/`), BMAD (a tree of ticket files and `tickets.toml`), ECC (`.stories/`), `claude-task-master` (`tasks.json`), `oh-my-claudecode` (a ledger of ordered stories).
- **The next task chosen by code.** `claude-task-master` picks it from dependencies and priority. BMAD's supervision loop takes the next ready ticket.
- **The worker reports up once.** In Cursor's final design a worker writes one handoff for the planner that asked: what was done, with notes, concerns, deviations and findings.

## Cost

### Models by role

| Source                           | Planning and coordination                     | Building             | Review and verification                                         | Search            |
| -------------------------------- | --------------------------------------------- | -------------------- | --------------------------------------------------------------- | ----------------- |
| `gsd-core`, the balanced profile | Opus for the planner                          | Sonnet               | Sonnet                                                          | Haiku             |
| `oh-my-claudecode`               | Opus                                          | Sonnet, set per task | Opus for code review and the critic, Sonnet for the verifier    | Haiku             |
| ECC                              | Opus for the planner and the architect        | Sonnet               | Sonnet                                                          | Haiku for helpers |
| `claude-task-master`             | Opus for the orchestrator                     | Sonnet               | Sonnet                                                          | not stated        |
| `superpowers`                    | tiers by role, no named models                | not stated           | the middle tier is the floor; the final review on the strongest | not stated        |
| `gstack`                         | the frontier tier for independent plan review | the smart tier       | the same family at full or medium effort for blocking reviewers | not stated        |
| Anthropic `code-review`          | Haiku for the gate, Sonnet for the summary    | not applicable       | Sonnet for rule compliance, Opus for bugs                       | not applicable    |
| Anthropic `feature-dev`          | not applicable                                | the main session     | Sonnet                                                          | Sonnet            |
| `wshobson/agents`, teams         | Fable for the lead                            | Opus                 | Opus                                                            | not stated        |

Other statements on models:

- OpenAI: build the prototype on the most capable model for every task, set up evaluations, then replace models with smaller ones where the evaluations still pass.
- Cursor: one model was better at planning and long autonomous work than a model specialised for coding. The team picks a model per role.
- Cognition: with a cheaper primary model that calls a smarter one, "the quality ceiling was set by the primary".
- `superpowers`: "Turn count beats token price".
- Anthropic's plugin rules: `inherit` unless there is a specific need.

### Budgets and limits on context

- `gstack`: a token cap for a ship run, spend caps per lane, and a handoff of the remaining steps to a fresh child when the budget runs low.
- `oh-my-claudecode`: a token budget for a run. At 90% it finishes the current unit, at 100% it stops in a state that can be resumed. Its own text says this cannot fire in headless runs.
- ECC: hooks warn at thresholds of context, cost, files touched and identical tool calls. None of them blocks.
- Addy Osmani: a hard budget per agent, a pause at 85% of it.
- Claude Code: `--max-turns` and `--max-budget-usd` for headless runs, `maxTurns` for a subagent.
- Sizes of instruction files: under 20,000 bytes per skill in `superpowers`, under 500 lines in the vendor rules and in `addyosmani/agent-skills`, 7 to 128 lines in `mattpocock/skills`. The agent files of `gsd-core` are 872 to 1,091 lines, and a full ship run of `gstack` reads about 91 thousand tokens of instructions.
- `gsd-core`: a plan of 2 tasks or fewer runs inline to save about 14 thousand tokens of spawn overhead.

### Measured numbers

| Source                         | Number                                                                                                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Anthropic, multi-agent guide   | Multi-agent implementations use 3 to 10 times more tokens than one agent on the same task.                                                                   |
| Anthropic, the research system | Agents use about 4 times more tokens than chats, multi-agent systems about 15 times more.                                                                    |
| Claude Code documentation      | Agent teams use about 7 times more tokens than standard sessions when teammates run in plan mode.                                                            |
| Anthropic, the harness post    | A game maker: one agent 20 minutes and 9 dollars, the harness 6 hours and 200 dollars. A later run on a newer model: 3 hours 50 minutes and 124.70 dollars.  |
| `superpowers`                  | About 13 dollars per run, the controller about half.                                                                                                         |
| `gstack`                       | `/review` costs 8.9 times a plain review. The full sequence completed in 0 of 20 runs of a pilot.                                                            |
| `oh-my-claudecode`             | 0 of 5 against 5 of 5 for the plain agent, on a small sanity run.                                                                                            |
| "When Single Agent Is Enough"  | 1,610 tokens per instance for one agent against 47,222 for 18 agents.                                                                                        |
| OpenCodeReview                 | About 385 thousand tokens and 1 minute 23 seconds per sample, against about 5,664 thousand tokens and 13 minutes for the general agent, with a higher score. |
| "A Gated Spec-Driven Workflow" | At least 11.74 million subagent tokens over nine features. 111 reviewer calls on 20 artefacts gave 508 findings, 75 of them blocking.                        |
| Cognition                      | Its review catches on average 2 bugs per pull request, and about 58% of them are severe.                                                                     |

## Instructions against enforcement

- **Claude Code best practices.** CLAUDE.md and prompts are guidance. Hooks, deny rules and managed settings are enforced by the harness. A rule that is still missed after more emphasis belongs in a hook. A tool list of a reviewer agent is enforced.
- **"A Gated Spec-Driven Workflow".** The paper calls its own workflow "enforcement by persuasion". The check of a block was run by the orchestrator that it checks. The paper cites another study where loop limits written only in a prompt were overrun, one loop reaching 67 iterations against a limit of 30.
- **OpenCodeReview.** Code fixes the scope, the tools, the output caps and the bound of 30 iterations. The model keeps only the open judgment.
- **OpenAI, harness engineering.** Custom linters and structural tests hold the architecture, and the message of a lint error carries the remedy for the agent.
- **`gstack`.** Sizing and the choice of reviewers are done by helper programs, not by the model. Its own files say that hooks exist because models skip steps.
- **`claude-task-master`.** The TDD phases and the limit of attempts are a state machine in code. The test results are still reported by the agent itself.
- **ECC.** The review filter is partly in code: a schema that requires proof, removal of duplicates, a verifier.
- **Agent teams.** Hooks can block the creation of a task, block its completion, and keep a teammate working when it goes idle.

## What the guides say about a hierarchy

- **Cursor.** Flat teams of peers failed: agents held locks, avoided hard tasks and made small safe changes. One agent with many roles (plan, explore, spawn, review, merge, judge) became pathological: it slept, did the work itself, refused to plan and claimed completion too early. The final design is recursive: a root planner that writes no code and does not know who takes its tasks, sub-planners that own their slices, and workers that do not talk to each other. The judge and the integrator were removed as bottlenecks. This was measured on research code at the scale of hundreds of agents.
- **OpenAI.** A small team built an internal product with no line written by hand. People steer, agents execute. Reviews are mostly agent to agent. The post says this suits settings where corrections are cheap.
- **Anthropic.** A split by role is "often counterproductive" and causes a "telephone game". A split by context works: the agent that builds a feature also writes its tests. In the harness post a planner and an evaluator were kept on the newer model and the sprint construct was removed. Without the planner the generator under-scoped.
- **Cognition.** Writes stay in one thread, and other agents add intelligence, not actions. A manager that delegates to child agents is live, with two named defects: managers are "overly prescriptive", and agents "assume they share state with their children". Open problems are "all communication problems", among them how a weaker model learns when to escalate.
- **Addy Osmani.** The repository lists a "router persona" and a "sequential orchestrator that paraphrases" as anti-patterns and caps the depth at one level. The post of the same author recommends the opposite: feature leads that start their own specialists, so that the parent talks to two agents only.
- **Google Cloud.** The hierarchical pattern has high complexity and many model calls, which raises latency and cost significantly. The coordinator pattern adds calls compared with one agent.
- **Microsoft.** Use the lowest level of complexity that meets the requirements. Among the anti-patterns: agents without a meaningful specialisation.
- **Claude Code.** Subagents can start subagents up to three layers below the main conversation. A nested subagent runs on the model of its parent by default. Agent teams are experimental and cannot be nested: only the lead manages the team.
- **The repositories.** In `superpowers` subagents may not start subagents. In `oh-my-claudecode` workers are forbidden to orchestrate. `gstack` uses subagents only for throwaway parallel work, a review with fresh eyes or another model family, never to run the procedure of the lane itself.

## Coder and tester as separate roles

- None of the stronger sets has them as two roles. `superpowers`, BMAD, `gsd-core`, `mattpocock/skills` and ECC have one implementer that writes the tests and the code. `gstack` and Anthropic's `feature-dev` have no coder agent at all: the main session builds.
- Anthropic's guide gives the reason in general form: sequential phases of the same work are a poor split.
- `claude-task-master` enforces the order of TDD in code instead: a red phase is rejected without failing tests, a green phase with any failure.
- OpenSpec requires that each group of tasks lands its own tests, and forbids a final testing group.
- `spec-kit` makes tests optional by default. `mattpocock/skills` moves refactoring out of the TDD loop into the review.

## Writing agent and skill files

- **Anthropic, the plugin rules.**
  - The description is the trigger: when to use the agent, two to four scenarios, and when not to use it.
  - The model is `inherit` unless there is a need.
  - Tools go by least privilege.
  - The best length is 500 to 3,000 characters, with 10,000 as the most.
  - Explain why, instead of writing MUST in capitals.
- **Anthropic, skill authoring.**
  - Add only the context the model lacks.
  - Match the freedom to the fragility of the operation.
  - Keep the body under 500 lines, with references one level deep.
  - Build at least three evaluation scenarios and record a baseline before the instructions.
  - Test with every model that will be used.
- **Anthropic, context engineering.**
  - Start with a minimal prompt on the best model.
  - Add instructions for the failures that were actually observed.
  - Use a few canonical examples instead of a list of edge cases.
- **Claude Code best practices.**
  - CLAUDE.md holds what the agent cannot find by reading the code.
  - Among the outdated habits it names: capitals, "think hard", "don't be lazy".
- **Cursor.**
  - Constraints work better than task lists.
  - Do not instruct what the model already knows.
  - Give explicit numbers for scope.
  - Treat the model like a brilliant new hire.
- **GitHub.**
  - A specific persona, exact commands early, examples over explanations.
  - Boundaries in three tiers.
- **What the repositories do against this.** `gstack`, BMAD, ECC and `wshobson/agents` use capitals and inflated personas heavily. Their own files or the reports note it as a weakness.

## Where the sources disagree

- **Manager agents.** Cursor and `gsd-core` build levels of planners. `addyosmani/agent-skills` calls a routing or paraphrasing manager an anti-pattern. Anthropic and Cognition warn about the loss of information at each handoff.
- **Who decides.** `superpowers`, `gsd-core` and `gstack` give the agent most decisions. `mattpocock/skills` gives every decision to the user, on purpose.
- **A cap on questions.** `spec-kit` caps them at 3 and 5. `mattpocock/skills` refuses a cap and records why.
- **What happens at the limit of the review.** `superpowers` lets the manager rule. `gsd-core` and `wshobson/agents` ask the person. `gstack` ships with open notes or stops.
- **How many reviewers.** `gstack` and `oh-my-claudecode` use panels of reviewers. "When Single Agent Is Enough" measured that one reviewer with a merged checklist does as well for far less.
- **What the second pass does.** OpenCodeReview lets it only remove findings. Critic agents in `oh-my-claudecode` and in this project add them.
- **Review as a gate.** OpenAI keeps the gates minimal and fixes errors afterwards. Most repositories block on review.
- **Whether a harness helps at all.** `gstack` and `oh-my-claudecode` publish runs where the pipeline did worse than the plain agent. Anthropic's harness produced a better application at more than 20 times the cost.

## What no source provides

- A ready stack of three levels.
- One agent that plans an epic and also supervises its delivery on an issue tracker.
- A task manager that writes the specification of its own task.
- A cap on review rounds that depends on the size of the task.
- A measurement that a pipeline of levels beats one agent on ordinary product work for one developer. The measurements that exist are for research code at large scale (Cursor), for one application built from a prompt (Anthropic), or negative (`gstack`, `oh-my-claudecode`).
