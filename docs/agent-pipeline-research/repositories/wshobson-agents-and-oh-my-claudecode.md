# wshobson/agents and Yeachan-Heo/oh-my-claudecode

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent read the repositories through the GitHub API on their default branches; nothing was cloned or run. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Read-only via `gh api`; nothing cloned or written. Line counts are `wc -l`, dates are the last commit on the path. Not read in depth: wshobson `team-debugger`, conductor `manage/setup/status/revert`, `agent-orchestration` commands; OMC `deep-interview` (823 lines, grepped only), `planner/architect/analyst` bodies, `src/` runtime code.

## 1. wshobson/agents (main, pushed 2026-12-02)

**1. Modes**

- `plugins/agent-teams` (needs `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`). `/team-feature`: analyse, split into streams with exclusive file ownership, spawn `team-lead` + N `team-implementer`, TaskCreate with `blockedBy`, monitor, build/test integration check, shutdown. `/team-review`: one `team-reviewer` per dimension; the lead dedups by file:line and takes the higher severity. `/team-spawn` has seven presets.
- `plugins/ship-mate` `/ship stories/x.md`: per task in the story, scan, orchestrate (PM writes the spec), architect (plan, pause for human), implement, review, qa, playwright (frontend only).
- `plugins/conductor`: `setup`, `new-track` (interview, `spec.md`, `plan.md`), `implement`. A single agent does TDD per task; the only subagent is a validator.
- `full-stack-feature` (9 steps), `tdd-cycle` (12 steps), `full-review` (5 phases): one scripted command each, spawning mostly `general-purpose` subagents with inline role prompts.
- `agent-orchestration`: by its file list, only agent-tuning commands; not delivery orchestration.

**2. Three levels**

- Epic: no supervising agent found. Nearest are conductor's `tracks.md` registry and ship-mate's story file with a task checklist.
- Task: `ship-mate/commands/ship.md` (router), `agent-teams/agents/team-lead.md`, `commands/team-feature.md`.
- Role: `team-implementer`, `team-reviewer`, `team-debugger`; ship-mate `orchestrate/architect/implement/review/qa/playwright`.
- Missing: epic supervision, a general decision-rights rule, and "do it yourself versus delegate".

**3. Scaling**

- Team size table, 1-2 up to 4-5 by complexity (`team-composition-patterns/SKILL.md`).
- `--complexity simple|medium|complex` in `full-stack-feature.md` is parsed and stored but changes no step.
- ship-mate skips playwright for BACKEND tasks; `tdd-cycle --incremental` exists.
- No light path anywhere.

**4. Decision rights**

- ship-mate is the only explicit rule set:
  - `orchestrate.md` "Mandatory halt triggers": contradictory requirements, uncovered security/privacy, unclear criteria affecting user behaviour, scope change.
  - `architect.md` "Check for Escalation Triggers": external API contract, schema affecting existing data, auth model, complexity beyond the story, insufficient information. The plan always pauses for approval regardless.
  - `review.md` taxonomy: Critical pauses for the human, Should Fix is auto-resolved by the developer, Consider is logged only.
- `team-lead.md` says only "Escalates blockers to the user promptly".
- conductor, full-stack-feature and tdd-cycle require human approval at every phase and halt on any failure.
- No ADR or decision log. ship-mate records "Assumptions Made" in `orchestrator-output.md`.
- State files: `.claude/pipeline/state.json`, `conductor/tracks/<id>/metadata.json`, `.full-stack-feature/state.json`.

**5. Review and verification**

- The ship-mate reviewer gets the diff, `AGENTS.md`, the architect plan and the spec.
- Caps: review 2 iterations, QA 2 iterations, then `flags.escalated` and a pause. `ship.md` "Anti-Loop Guards" add a no-cyclic-handoff rule and a two-handoff rule.
- agent-teams has no fix loop for review; `team-feature` Phase 6 creates fix tasks with no cap.
- tdd-cycle gates say "fix and re-verify" with no cap.

**6. Handoffs and state**

- Numbered output files per step, with the rule to read prior step files and not rely on context memory.
- agent-teams uses TaskList + SendMessage and a task template: Objective, Owned Files, Requirements, Interface Contract, Acceptance Criteria, Out of Scope.
- Keeping the lead's context small is not addressed; `team-review` puts the full diff in every reviewer prompt.

**7. Cost**

- Models: `team-lead` fable; `team-implementer`, `team-reviewer`, `conductor-validator`, `tdd-orchestrator` opus; ship-mate orchestrate/implement/qa/playwright sonnet, architect/review inherit.
- Repo-wide (`docs/agents.md`): Fable 2, Opus 54, Sonnet 70, Haiku 24, Inherit 52.
- No token budgets. Teams are 2-5; broadcasts are discouraged.

**8. Evidence**

- `plugins/plugin-eval` static scoring (no model calls) with a snapshot test. The LLM-judge layer is self-described as experimental and not validated against human labels.
- `docs/verified/README.md` (2026-11-23) measures only the paid "Verified" workflows; the free ones "have yet to be measured as baselines".
- Key file dates: January to November 2026.

**9. Files worth reading** (base `https://github.com/wshobson/agents/blob/main/`)

| Path                                                               | Lines | Changed    | Why                                                                         |
| ------------------------------------------------------------------ | ----- | ---------- | --------------------------------------------------------------------------- |
| `plugins/ship-mate/commands/ship.md`                               | 204   | 2026-11-22 | compact stage router with a state file, iteration caps and anti-loop guards |
| `plugins/ship-mate/agents/review.md`                               | 173   | 2026-05-11 | three-tier findings mapped to who acts                                      |
| `plugins/ship-mate/agents/architect.md`                            | 142   | 2026-05-11 | concrete escalation triggers                                                |
| `plugins/agent-teams/agents/team-lead.md`                          | 92    | 2026-08-15 | lead lifecycle and file-ownership rules                                     |
| `plugins/agent-teams/skills/task-coordination-strategies/SKILL.md` | 163   | 2026-02-05 | delegation task template, dependency graphs                                 |
| `plugins/agent-teams/skills/team-composition-patterns/SKILL.md`    | 141   | 2026-05-17 | sizing heuristics                                                           |
| `plugins/conductor/commands/new-track.md`                          | 414   | 2026-01-17 | spec and plan artifact shapes, six-question cap                             |

**10. Weak points**

- Checkpoint-heavy by design: conductor, full-stack-feature, tdd-cycle (4 checkpoints) and full-review would reproduce "everything escalated" and "heavy process on small tasks".
- Expensive defaults: Fable lead plus Opus workers; full-review runs 8 reviewer passes.
- ship-mate still runs seven stages and a mandatory plan approval for every task; it uses persona inflation ("25 years", "30 years") and forces a FRONTEND/BACKEND binary.
- agent-teams depends on an experimental API (`TeamCreate/TeamDelete`); OMC's team skill states these were removed in Claude Code 2.1.178+, so it is possibly stale.
- Orchestrator agents such as `tdd-orchestrator` are capability lists, not procedures.

## 2. Yeachan-Heo/oh-my-claudecode (main, pushed 2026-12-04, v5.8.10)

**1. Modes** (skills; the lead is the main session)

- Canonical: `plan`, `execute`, `review`, `verify` (`CLAUDE.md`). `ultrawork`, `swarm`, `pipeline` and others were retired in 5.0.0.
- `ralplan`: Planner, then Architect and Critic independently on one fixed plan snapshot; Planner synthesises. The plan ends with an ADR section and stops as `pending approval`.
- `autopilot`: Phase 0 analyst + architect write the spec; 1 architect plans, critic validates; 2 tiered executors in parallel; 3 QA; 4 architect + security-reviewer + code-reviewer must all approve; 5 closeout. It skips phases 0-1 when a ralplan plan exists.
- `ralph`: `prd.json` stories ordered by risk. Per story: delegate, then `omc ralph verify` (baseline diff by exit code). After all stories: reviewer, mandatory deslop pass, re-verify, closeout.
- `team`: `team-plan -> team-prd -> team-exec -> team-verify -> team-fix (loop)`, with specialist agents per stage chosen by the lead.
- `ultragoal`: durable ledger of ordered stories across sessions. `sdd`: interview, spec with EARS criteria, plan, test-first.

**2. Three levels**

- Epic: partial. `ultragoal` (ledger, checkpoints, final quality gate), ralph's PRD, `deep-interview` + `ralplan` for planning. No agent supervises separate task managers; workers are forbidden to orchestrate (team "Agent Preamble").
- Task: `skills/team`, `autopilot`, `ralph`, `sdd`.
- Role: 19 files in `agents/`.
- Missing: a manager-of-managers level and a single written decision-rights policy.

**3. Scaling**

- `skills/execute/SKILL.md` "Scale": single unit is done directly; several units go to parallel executors; coordinated work goes to team. It warns against coordination for one-pass work.
- `docs/shared/verification-tiers.md`: LIGHT (<5 files, <100 lines, full tests), STANDARD, THOROUGH (>20 files or security/architecture), with path patterns.
- `executor.md` classifies Trivial/Scoped/Complex; `code-reviewer.md` skips Stage 1 for trivial changes; `review` keeps a small diff to one pass.
- The ralplan gate lets concrete prompts (file path, issue number, symbol) skip planning.
- ralph's `repoQualityClass` (prototype/production/library) scales strictness.

**4. Decision rights**

- `autopilot` "Escalation_And_Stop_Conditions", AFK assumption protocol: guesses are recorded as assumptions (statement, basis, reversibility). A guess passing the "ADR test" (hard to reverse, surprising, real trade-off) goes to `.omc/autopilot/decisions-pending.md` and is built only in its reversible direction. The completion report leads with open assumptions.
- `sdd` Interview: "Ask only if the answer changes behavior, scope, or a safe assumption"; otherwise decide and record.
- `plan/SKILL.md` question table: codebase facts go to explore, never the user; preference, scope and requirements go to the user, one question at a time.
- ralph `PRD_Criterion_Amendments`: evidence ledger for changed criteria.
- Push or PR only with explicit authorisation.
- State: `.omc/state/*.json`, `.omc/handoffs/<stage>.md` (Decided / Rejected / Risks), `.omc/plans/`, `progress.txt`.

**5. Review and verification**

- `verifier` (sonnet, read-only) runs the commands itself and gives a status per acceptance criterion. `CLAUDE.md`: "Never self-approve in the same active context".
- `code-reviewer`: severity times confidence; only high-confidence CRITICAL/HIGH block.
- `critic`: mandatory Self-Audit and Realist Check that downgrade inflated findings.
- `review`: two axes (standards, intent), "Advisory by default".
- Limits:

| Where                | Limit                              | At the limit                                  |
| -------------------- | ---------------------------------- | --------------------------------------------- |
| team                 | `max_fix_loops` 3                  | terminal `failed` plus an incident note       |
| autopilot QA         | 5 cycles, or same error 3 times    | stop and report                               |
| autopilot validation | 3 rounds                           | stop and report                               |
| ralplan              | 5 iterations                       | present best version to the user              |
| executor             | 3 failed attempts                  | escalate to architect                         |
| sdd                  | 2 attempts                         | stop with 2 options and a recommendation      |
| ralph                | no hard cap on reviewer rejections | reports an issue recurring over 3+ iterations |

**6. Handoffs and state**

- Stage handoff files of 10-20 lines, pasted into the next stage's spawn prompts.
- Task list with owners pre-assigned by the lead; fixed worker preamble (claim, work, complete, report).
- Closeout appends at most three lines to `.omc/notepads/<mode>/problems.md`.
- Lead context: handoffs survive compaction; review sub-agent briefs are capped near 400 words; ralplan offers a "compact, then approve" option.

**7. Cost**

- Opus: analyst, architect, planner, critic, code-reviewer, security-reviewer, code-simplifier.
- Sonnet: executor, verifier, debugger, designer, test-engineer, qa-tester, tracer, scientist, git-master, document-specialist.
- Haiku: explore, writer.
- Executor model is overridden per task (haiku/sonnet/opus). Team "cost mode" downgrades one tier; verify stays at least sonnet.
- `OMC_RUN_BUDGET_TOKENS`: finish the current unit at 90%, stop resumably at 100%. ralph states this cannot fire in headless runs.
- Team fan-out goes up to 20; executor may use at most 3 explore agents.

**8. Evidence**

- Large vitest suite: about 2,045 test files in the tree, including `dist/` copies. It covers runtime, state, routing, PRD logic and some prompt contracts.
- `benchmarks/` has prompt benchmarks with fixtures and ground truth, but `benchmarks/baselines/2026-03-08-consolidation.json` holds placeholder zeros.
- `benchmark/predictions/*/stats.json` (2026-01-27, 5-instance SWE-bench sanity run) records omc 0/5 completed against vanilla 5/5; the cause is not stated.
- Key files changed October to December 2026.

**9. Files worth reading** (base `https://github.com/Yeachan-Heo/oh-my-claudecode/blob/main/`)

| Path                                | Lines | Changed    | Why                                                                                     |
| ----------------------------------- | ----- | ---------- | --------------------------------------------------------------------------------------- |
| `skills/autopilot/SKILL.md`         | 268   | 2026-11-01 | assumption and pending-decision protocol, loop caps                                     |
| `skills/sdd/SKILL.md`               | 67    | 2026-11-08 | lightest full spec-to-TDD flow, with ask-or-decide and two-attempt stop rules           |
| `skills/execute/SKILL.md`           | 52    | 2026-10-09 | scale-to-task rule                                                                      |
| `skills/team/SKILL.md`              | 993   | 2026-11-08 | read lines 95-200 and 443-503: stage routing, fix loop, handoff format, worker preamble |
| `docs/shared/verification-tiers.md` | 98    | 2026-10-13 | size-based verification tiers                                                           |
| `agents/code-reviewer.md`           | 244   | 2026-11-28 | severity/confidence verdict rule                                                        |
| `agents/critic.md`                  | 279   | 2026-11-28 | Self-Audit and Realist Check                                                            |
| `agents/verifier.md`                | 113   | 2026-11-28 | evidence-per-criterion report                                                           |

**10. Weak points**

- Prompts are long and bound to the `omc` CLI, hooks and MCP state tools; ralph is not portable as a prompt alone.
- Token-heavy steps: autopilot Phase 4 uses three Opus-class reviewers that must all approve; ralplan can run 5 rounds of three Opus agents; ralph has a mandatory deslop pass and a STANDARD-tier floor even for tiny changes.
- `critic.md` framing pushes toward rejection ("plans average 7 rejections before being actionable").
- The Stop-hook continuation ("The boulder never stops") works against stopping on a question.
- Docs drift: `verification-tiers.md` puts LIGHT on a haiku architect while ralph floors at STANDARD; `agent-tiers.md` lists a `vision` agent absent from `agents/`; `mode-hierarchy.md` still names retired modes.
- High churn (16 skills retired in 5.0.0) and about 80 skills in total.
