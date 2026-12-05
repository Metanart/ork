# addyosmani/agent-skills, mattpocock/skills and open-gsd/gsd-core

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent read the repositories through the GitHub API on their default branches; nothing was cloned or run. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Read-only through `gh api`; nothing cloned or run. Fully read: the addyosmani lifecycle skills, commands and personas, and all the mattpocock skills named below. Read by section only (headings plus targeted parts): addyosmani TDD, shipping and context-engineering skills; the large GSD agent and workflow files (planner, verifier, plan-checker, plan-phase, execute-phase, quick, autonomous, manager). One temporary file listing I wrote to the scratchpad was deleted.

---

## 1. addyosmani/agent-skills (active, pushed 2026-12-03)

**1. What it is.** A Claude Code plugin of 24 process skills, 5 reviewer personas and 10 slash commands. The flow is user-driven: `/spec` → `/plan` → `/build` → `/test` → `/review` → `/ship`. `skills/using-agent-skills/SKILL.md` is the router and lists the full skill sequence.

**2. Three levels.**

- Epic: only partly. `skills/spec-driven-development/SKILL.md` "Phase 0: Scope Check" produces a capability map (module ids, dependencies, build order) and then one spec per module. No supervising agent.
- Task: `skills/planning-and-task-breakdown/SKILL.md` and `.claude/commands/build.md` (`/build auto` runs a whole plan in the main session).
- Roles: `agents/code-reviewer.md`, `test-engineer.md`, `security-auditor.md` (review-only). No coder persona.
- Missing by design: any manager agent. `references/orchestration-patterns.md` lists "router persona" and "sequential orchestrator that paraphrases" as anti-patterns and caps depth at one (command → personas).

**3. Scaling by size.** Weak. Each skill has a "When NOT to use" (spec: single-line fixes; planning: single-file changes). Task sizes XS–XL, with XL to be split. The one hard rule is in `/ship`: skip the three-reviewer fan-out only if ≤2 files, <50 diff lines and no auth, payments, data access or config.

**4. Decision rights.**

- `using-agent-skills` "Core Operating Behaviors" 1–2: state assumptions and proceed unless corrected; stop on conflicting requirements.
- The spec template's "Boundaries": Always / Ask first / Never, per project.
- `build.md` step 6: one plan approval, then stop only for a failing test with no obvious fix, a spec gap, or anything not undoable with `git revert`.
- Human decisions come from `skills/interview-me/SKILL.md` (one question at a time with a guess attached, stop when the next three reactions are predictable). Stored in `SPEC.md` ("Open Questions", "Out of Scope (Deferred)"), optionally `docs/intent/<topic>.md`.
- The default spec flow still has a human gate after each of four phases.

**5. Review.**

- `/review` runs the five-axis skill in the main session; only `/ship` spawns fresh-context personas in parallel and merges in the main agent.
- `code-review-and-quality`: approve when the change "definitely improves overall code health"; severity labels Critical / Required / Optional / Nit / FYI; drop findings that callers or tests rule out; zero findings is valid.
- No loop limit in code review. `skills/doubt-driven-development/SKILL.md` Step 5 caps fresh-context review at 3 cycles and flags "doubt theater".

**6. Handoffs.** `SPEC.md` or `spec/SPEC-<module>.md`, `SPEC-<change>.md` delta specs with a `Status:` line, `tasks/plan.md` (with `Source spec:`), `tasks/todo.md` or tracker items, one commit per task.

**7. Cost.** No model set on any persona (the patterns file only suggests Haiku / Sonnet / Opus per persona). Skills capped at 500 lines (`docs/skill-anatomy.md`); lifecycle skills run 235–403 lines, commands 17–73, personas 95–184. Context guidance: under 2,000 focused lines per task.

**8. Quality evidence.** Strongest of the three: `evals/` with three tiers (structure and trigger routing in CI, behavioral runs through headless Claude on demand), a case file per skill, pressure cases. `evals/skill-impact.md` (rejected-changes ledger) is empty. Key files changed 2026-10 to 2026-12.

**9. Files to read.**

| Path                                                                                                                                            | Lines | Changed    | Why                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---------- | ------------------------------------------------------------ |
| [.claude/commands/build.md](https://github.com/addyosmani/agent-skills/blob/main/.claude/commands/build.md)                                     | 45    | 2026-11-07 | Single approval gate plus a precise stop-and-ask list        |
| [skills/spec-driven-development/SKILL.md](https://github.com/addyosmani/agent-skills/blob/main/skills/spec-driven-development/SKILL.md)         | 307   | 2026-11-16 | Capability map, delta specs, Always / Ask first / Never      |
| [skills/planning-and-task-breakdown/SKILL.md](https://github.com/addyosmani/agent-skills/blob/main/skills/planning-and-task-breakdown/SKILL.md) | 259   | 2026-11-14 | Task template, sizing table, tracker as task target          |
| [skills/code-review-and-quality/SKILL.md](https://github.com/addyosmani/agent-skills/blob/main/skills/code-review-and-quality/SKILL.md)         | 403   | 2026-11-25 | Approval standard and severity labels that cut review rounds |
| [skills/doubt-driven-development/SKILL.md](https://github.com/addyosmani/agent-skills/blob/main/skills/doubt-driven-development/SKILL.md)       | 245   | 2026-11-01 | Bounded review loop, finding classification                  |
| [references/orchestration-patterns.md](https://github.com/addyosmani/agent-skills/blob/main/references/orchestration-patterns.md)               | 370   | 2026-04-20 | The cost argument against manager agents                     |

**10. Weak points.** Argues directly against the level 0 and level 1 managers this design wants. Human approval after every phase by default. Rules such as "STOP, do not proceed with a guess" push escalation up, not down. Skills are long and overlap. Code review text is written for human teams ("respond within one business day"). `doubt-driven-development` requires offering a cross-model review on every cycle.

---

## 2. mattpocock/skills (active, pushed 2026-12-04, v1.3.2)

**1. What it is.** About 30 short skills. Main flow per `skills/engineering/ask-matt/SKILL.md`: `/grill-with-docs` → optional `/prototype` → `/to-spec` → `/to-tickets` → `/implement` per ticket or `/implement-spec` for all → `/code-review` → `/pr` → `/retro`. `/wayfinder` is the on-ramp for efforts too big for one session.

**2. Three levels.**

- Epic: `wayfinder` (a map issue with child "decision tickets", resolved one per session; it plans and does not build), then `to-spec` and `to-tickets`. `skills/in-progress/chief-of-staff/SKILL.md` is the closest thing to a supervisor: delegates to background subagents, keeps a dated wiki, runs a retro on about one in five subagent sessions.
- Task: `implement-spec` (reads tickets as a task graph, runs a fresh implementer per ticket in its own worktree, a merger subagent, one review of the integration branch) and `implement` (single session: TDD, commit, code review).
- Roles: defined inline in prose only (implementer, merger, exploration, Standards reviewer, Spec reviewer, research). No agent definition files; `agents/openai.yaml` files are invocation stubs.
- Missing: named role agents with tools and model, a verifier, an escalation policy.

**3. Scaling by size.** `ask-matt` step 3: "is this a multi-session build?" No → `/implement` in the same context; yes → spec and tickets. Wayfinder stops if charting finds no open decisions. The human chooses; nothing is automatic.

**4. Decision rights.**

- `skills/productivity/grilling/SKILL.md`: finding facts "is your job, never the user's"; decisions are the user's. Every decision goes to the user, in rounds, each with a recommended answer worded so "yes" accepts it. There is no class of decisions the agent takes alone.
- No question cap, on purpose (`.out-of-scope/question-limits.md`, citing an issue titled "Codex just asked me 200 questions").
- `to-spec` does no interview; it only confirms test seams. `tdd` requires seams confirmed by the user before any test.
- Wayfinder labels tickets HITL or AFK.
- `domain-modeling` offers an ADR only if hard to reverse, surprising without context, and a real trade-off.
- Stored in `GLOSSARY.md`, `docs/adr/`, the spec's "Implementation Decisions", and the wayfinder map's "Decisions so far".

**5. Review.** `skills/engineering/code-review/SKILL.md`: two parallel fresh-context subagents, Standards (repo docs plus 12 Fowler smells as judgement calls) and Spec (missing, unasked, wrong), each under 400 words, reported side by side and never merged. In `implement-spec` there is one review for the whole branch and one fresh implementer fixes everything; no re-review is specified. `software-factory/SKILL.md` says to cap every loop "at a few tries before a human"; its rework task fixes only what the review named.

**6. Handoffs.** "Context pointers" to spec, tickets, research notes and commits instead of restated content. Spec issue; ticket issues with native blocking edges and acceptance criteria, no file paths; research notes outside the repo; integration branch and draft PR; `handoff` file in the temp directory.

**7. Cost.** No model per agent. Every subagent starts with a fresh context. Tickets sized to one fresh context window; wayfinder tickets to a 100K-token session; "smart zone" about 150k tokens. `ask-matt/PHASE-BOUNDARIES.md` orders continue / clear / handoff / subagent / compact. Skills are 7–128 lines, typically 30–100.

**8. Quality evidence.** No evals or tests; CI only checks frontmatter. Changesets and a changelog. Most key files changed 2026-12-03/04, so they are still moving.

**9. Files to read.**

| Path                                                                                                                                                        | Lines       | Changed                                          | Why                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------ | --------------------------------------------------------------- |
| [skills/engineering/implement-spec/SKILL.md](https://github.com/mattpocock/skills/blob/main/skills/engineering/implement-spec/SKILL.md)                     | 42          | 2026-12-04                                       | A complete task-level manager in 42 lines                       |
| [skills/engineering/to-tickets/SKILL.md](https://github.com/mattpocock/skills/blob/main/skills/engineering/to-tickets/SKILL.md)                             | 105         | 2026-11-29                                       | Vertical slices with blocking edges as GitHub sub-issues        |
| [skills/productivity/grilling/SKILL.md](https://github.com/mattpocock/skills/blob/main/skills/productivity/grilling/SKILL.md)                               | 30          | 2026-12-04                                       | Facts versus decisions; batched rounds with recommended answers |
| [skills/engineering/wayfinder/SKILL.md](https://github.com/mattpocock/skills/blob/main/skills/engineering/wayfinder/SKILL.md)                               | 128         | 2026-12-04                                       | Epic planning as decision tickets on the tracker                |
| [skills/engineering/code-review/SKILL.md](https://github.com/mattpocock/skills/blob/main/skills/engineering/code-review/SKILL.md)                           | 89          | 2026-12-03                                       | Two cheap, word-capped review axes                              |
| [skills/in-progress/software-factory/EXAMPLE-TASKS.md](https://github.com/mattpocock/skills/blob/main/skills/in-progress/software-factory/EXAMPLE-TASKS.md) | not counted | not checked (its SKILL.md: 98 lines, 2026-11-19) | Label-triggered explore / implement / review / rework runs      |

**10. Weak points.** Human-heavy: every decision is asked and nothing is delegated to the agent. No loop limits or recursion guards, by policy (`.out-of-scope/subagent-recursion.md`). No tests. `chief-of-staff` and `software-factory` are in-progress and not shipped in the plugin. `tdd` moves refactoring out of the loop into review, which conflicts with this project's red-green-refactor rule.

---

## 3. gsd-build/get-shit-done → open-gsd/gsd-core

**Status.** `gsd-build/get-shit-done` is archived (last push 2026-05-31); its README redirects to `open-gsd/gsd-core`. `gsd-build/gsd-2` is also archived. I read `open-gsd/gsd-core`: default branch `next`, MIT, pushed 2026-12-05, version 1.7.0.

**1. What it is.** An installed framework: 72 commands, about 90 workflows, 32 agents, 118 reference files and a Node CLI. Per phase: discuss → plan (researcher → planner → plan-checker) → execute (parallel waves of executors) → verify → ship. Commands in `commands/gsd/` are thin and load `gsd-core/workflows/*.md`.

**2. Three levels.**

- Epic (milestone): `workflows/new-milestone.md`, `agents/gsd-roadmapper.md`, and as supervisors `workflows/autonomous.md` (runs all phases) and `workflows/manager.md` (dashboard; discuss inline, plan and execute in background).
- Task (phase): `workflows/discuss-phase.md`, `plan-phase.md`, `execute-phase.md`.
- Roles: `agents/gsd-planner.md`, `gsd-executor.md`, `gsd-verifier.md`, `gsd-plan-checker.md`, `gsd-phase-researcher.md`, `gsd-code-reviewer.md`, `gsd-code-fixer.md`.
- Missing: tracker integration (state lives in `.planning/` files), and a separate test-writer role.

**3. Scaling by size.** The best of the three.

- `/gsd:fast` (`workflows/fast.md`): inline, no subagents, only if ≤3 file edits, ≤1 minute, no new dependencies or architecture changes; otherwise it redirects.
- `/gsd:quick` (`commands/gsd/quick.md`): planner plus executor, skipping research, discussion, plan-checker and verifier; add back with `--discuss`, `--research`, `--validate` (plan check max 2 iterations) or `--full`.
- Full phase loop for the rest. The user or the `/gsd:do` router chooses.
- `workflow.inline_plan_threshold` (default 2): plans with ≤2 tasks run inline to avoid about 14K tokens of spawn overhead.

**4. Decision rights.** The most reusable material.

- `gsd-core/references/autonomous-smart-discuss.md` Sub-step 3.5: reversible technical choices are decided alone and shown in one "Decided autonomously" table; hard-to-reverse technical choices are asked with a recommendation; product and UX questions are asked neutrally. Unsure → treat as hard to reverse; unsure technical versus product → product. Pure-infrastructure phases skip discussion.
- `gsd-core/references/planner-reversibility.md`: `reversible` / `costly` / `one-way`; only `one-way` inserts a human checkpoint; warns against "checkpoint fatigue".
- `agents/gsd-executor.md` `<deviation_rules>`: Rules 1–3 (bugs, missing critical functionality, blockers) fixed without asking; Rule 4 (new table, new service layer, library switch, breaking API) stops for the user. Three fix attempts per task; out-of-scope findings go to `deferred-items.md`.
- `workflows/discuss-phase.md`: a list of what not to ask the user; scope fixed by the roadmap. `discuss-phase-assumptions.md` aims at "~2-4 corrections vs ~15-20 questions".
- Stored in `<phase>-CONTEXT.md` (numbered decisions with a reversibility rating, "Claude's Discretion", deferred ideas) and `DISCUSSION-LOG.md`; earlier CONTEXT files are read so nothing is asked twice.

**5. Review.**

- Plan-checker (read-only) reviews plans. `references/revision-loop.md`: max 3 iterations, early escalation if the issue count does not decrease.
- Verifier is adversarial and treats the executor's summary as not evidence.
- Code review plus fixer auto loop is capped at 3 (`workflows/code-review-fix.md`). Node repair budget is 2.
- `references/gates.md` names four gate types: pre-flight, revision, escalation, abort.

**6. Handoffs.** `.planning/`: PROJECT, REQUIREMENTS, ROADMAP, STATE; per phase CONTEXT → RESEARCH → PLAN (tasks with verify and done) → SUMMARY → VERIFICATION → REVIEW. Orchestrators pass paths, not contents.

**7. Cost.**

- `references/model-profiles.md`: a per-agent table for five profiles. In `balanced`: planner Opus; executor, verifier and plan-checker Sonnet; codebase mapper Haiku.
- `references/context-budget.md`: orchestrators read frontmatter only and never inline files into prompts; plans hold 2–3 tasks at about 50% context; four degradation tiers.
- The prompts themselves are very large: core agents 872–1,091 lines, `plan-phase.md` 1,578, `execute-phase.md` 1,437.

**8. Quality evidence.** About 1,130 top-level test files, including size-budget and contract tests for prompts; I did not open them. No behavioral eval directory found. Key files changed 2026-11 to 2026-12.

**9. Files to read.**

| Path                                                                                                                                                                                                                                        | Lines     | Changed                 | Why                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------- | ---------------------------------------------- |
| [gsd-core/references/autonomous-smart-discuss.md](https://github.com/open-gsd/gsd-core/blob/next/gsd-core/references/autonomous-smart-discuss.md)                                                                                           | 365       | 2026-11-20              | The decide / recommend / ask rule for managers |
| [gsd-core/references/planner-reversibility.md](https://github.com/open-gsd/gsd-core/blob/next/gsd-core/references/planner-reversibility.md)                                                                                                 | 148       | 2026-11-09              | Reversibility taxonomy behind that rule        |
| [agents/gsd-executor.md](https://github.com/open-gsd/gsd-core/blob/next/agents/gsd-executor.md) (lines 145–245)                                                                                                                             | 872       | 2026-12-03              | Coder's four deviation rules                   |
| [gsd-core/references/revision-loop.md](https://github.com/open-gsd/gsd-core/blob/next/gsd-core/references/revision-loop.md)                                                                                                                 | 204       | 2026-09-05              | Capped review loop with stall detection        |
| [gsd-core/workflows/fast.md](https://github.com/open-gsd/gsd-core/blob/next/gsd-core/workflows/fast.md) and [commands/gsd/quick.md](https://github.com/open-gsd/gsd-core/blob/next/commands/gsd/quick.md)                                   | 132 / 191 | 2026-11-18              | Light paths and their entry criteria           |
| [gsd-core/references/context-budget.md](https://github.com/open-gsd/gsd-core/blob/next/gsd-core/references/context-budget.md) and [model-profiles.md](https://github.com/open-gsd/gsd-core/blob/next/gsd-core/references/model-profiles.md) | 125 / 298 | 2026-08-17 / 2026-11-20 | Orchestrator read rules; model per role        |

**10. Weak points.** Not liftable as files: it needs its installer, the CLI and `.planning/` state, and the README says not to copy `agents/` or `commands/`. Very heavy on the full path (about 25 gates in plan-phase; six or more agents per phase). The prompts are patched with many issue numbers, and a 1.2 MB changelog signals churn. Two archived predecessors in one year. Auto mode auto-approves most human-verify checkpoints.

---

**Across the three, against the stated pains.**

- Escalating everything: GSD's smart-discuss classification plus the executor's Rules 1–4 are the only explicit "decide alone versus ask" rules found.
- Too many review rounds: GSD's cap of 3 with stall detection, addyosmani's approval standard and severity labels, mattpocock's word-capped two-axis review.
- Heavy process on small tasks: GSD's fast / quick / full tiers with numeric entry criteria.
- Token cost: mattpocock's short skills and context pointers; GSD's model table and frontmatter-only reads.
