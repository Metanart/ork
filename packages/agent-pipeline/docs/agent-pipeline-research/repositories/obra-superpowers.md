# obra/superpowers

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent read the repositories through the GitHub API on their default branches; nothing was cloned or run. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Read via `gh api` on `main` (v7.0.2 of 2026-11-03, last push 2026-11-28). I read the skill and prompt files below in full, and only skimmed the release notes, two design specs and the README. I did not read the hook script or the separate evals repo.

## 1. What it is, end to end

A plugin of 15 skills. There is no `agents/` or `commands/` directory (not found): subagents are general-purpose agents filled from prompt templates inside the skill folders. A SessionStart hook injects `using-superpowers` (per release notes).

1. `brainstorming`: draws out intent, lays out approaches, writes a design doc, human approves.
2. `writing-plans`: writes the task plan; human reviews it and picks the execution method.
3. `using-git-worktrees`: isolates the work.
4. Execution, one of:
   - `subagent-driven-development` (SDD): a controller runs a fresh implementer and a fresh reviewer per task, then a whole-branch review.
   - `executing-plans`: the session does every task inline, then one fresh whole-branch review.
5. `finishing-a-development-branch`: human picks merge, PR or keep.

Cross-cutting: `test-driven-development`, `verification-before-completion`, `systematic-debugging`, `receiving-code-review`, `diagnosing-superpowers`.

## 2. Mapping to the three levels

- **Level 0 (epic): partial.** `brainstorming` covers requirements and design, and splits "several independent projects" to be brainstormed one at a time. `writing-plans` (Scope Check) asks for one plan per subsystem. Missing: any supervisor across plans or PRs, tracker integration, status beyond one plan's ledger.
- **Level 1 (task manager): closest match is the SDD controller** (`skills/subagent-driven-development/SKILL.md`). `executing-plans` is the "do it myself plus one reviewer" variant. Missing: the manager does not write the spec, and the human, not the manager, picks the path.
- **Level 2 (roles):** `implementer-prompt.md`, `task-reviewer-prompt.md` (spec and quality in one pass), `re-review-prompt.md`, `requesting-code-review/code-reviewer.md` (final review), `brainstorming/builder-check-prompt.md` (spec reader). Missing: separate tester, security reviewer, architect, docs role.

## 3. Scaling by task size

- `brainstorming`, "First: What Do You Actually Know?": if everything is in the request, just do it.
- `brainstorming`, "Size the Work": a small change gets a short doc with no builder check; a project gets a full doc plus builder check. The agent sizes it, the human can override, and it steps up if the work grows.
- `writing-plans`, "Execution Handoff": subagent-driven or native (inline). The agent recommends with one sentence; the human chooses.
- `references/batching.md`: same-shape small edits go in one dispatch.
- `writing-plans`, "Task Right-Sizing": fold setup and config into the task that needs them.
- Even a small change still needs design-doc approval and a plan (the HARD-GATE) unless the user opts out.

## 4. Decision rights

- **Rule:** SDD and `executing-plans` intros, "Rulings, not stalls". The agent decides conflicts, ambiguities, plan defects and cap overruns, with the spec as binding authority.
- **Four stops only:** irreversible or destructive operations, security-sensitive actions, side effects outside the worktree (merge, push, publish), and a plan where "every path forward is a guess".
- **Decision log:** ledger at `.superpowers/sdd/<plan>/progress.md`, with lines `Ruling: <decided> — <why> — <what it costs if wrong>`. All rulings are listed in the final message under "Rulings I made" (`references/final-review.md`, Finish).
- **Questions to the human:** `brainstorming`, "The Conversation": ask only when the answer "would change what gets built"; process steps are the agent's calls. The builder check sorts questions into answered, minor (agent decides and marks it) and theirs, with one round to the human.
- **Implementer escalation** goes to the controller, never the human (`references/handling-reports.md`).
- **Human gates:** approach pick, design approval, plan review plus method choice, finish menu.

## 5. Review and verification

- **Per task:** one fresh reviewer gives two verdicts. Inputs are three files (brief, implementer report, a `git diff -U10` package) plus global constraints copied verbatim. It does not crawl the codebase except for a named risk, and does not re-run the suite.
- **Filtering:** Critical, Important, Minor, with a calibration paragraph. Minor never enters the loop and is ledgered as deferred. The controller may not pre-judge findings.
- **Fix loop** (`references/fix-loop.md`): at most 5 rounds per task. Rounds 1-3 resume the same implementer; rounds 4-5 use a fresh implementer on a stronger model. Each re-review is scoped to the findings and the fix diff; out-of-scope observations do not extend the loop.
- **At the cap:** the controller adjudicates (parks with a ruling, or rules the smallest unblocking change). No human stop.
- **Final:** whole-branch review on the most capable model, one fix subagent for all findings, one scoped re-review, no second wave.
- **Inline path:** one final review; the executor re-grades severity "by effect", then makes one fix pass verified by a failing-then-passing test, with no re-review.
- **Plan:** self-review checklist only, no subagent.

## 6. Handoffs

- Design doc: `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`, committed.
- Plan: `docs/superpowers/plans/YYYY-MM-DD-<feature>.md`. Header has Goal, Architecture, Tech Stack, Spec path, Global Constraints, Review Focus. Each task has Files, Interfaces (Consumes/Produces) and checkbox steps.
- Per-plan git-ignored workspace: `progress.md`, `task-N-brief.md`, `task-N-report.md`, `review-<base>..<head>.diff`, produced by bash helpers in `scripts/`.
- Implementer returns at most 15 lines with status `DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT`.

## 7. Cost controls

- **Models:** SDD "Model Selection" sets tiers by role, not named models. Always state the model explicitly; mid-tier is the floor for reviewers; "Turn count beats token price".
- **Context hygiene:** artifacts pass as file paths, no session history in dispatches, one-line narration, long test output to a file, subagents may not spawn subagents.
- **Skill size:** every `SKILL.md` stays under 20,000 bytes (`tests/skill-size/test-skill-size.sh`), with detail in `references/` read at point of use.
- **Optional:** a mid-tier orchestrator subagent (`skills/using-superpowers/references/claude-code-tools.md`).
- **Numeric token budgets:** not found.

## 8. Evidence of quality

- `RELEASE-NOTES.md` is versioned and issue-linked, with measured eval results (for example, filler questions 41 to 23).
- Design specs with cost breakdowns: `docs/superpowers/specs/2026-06-10-strict-cost-sdd-design.md` (about $13 per run, the controller about half) and `2026-07-15-sdd-fix-loop-redesign-design.md`.
- `tests/` holds structural and headless-CLI tests plus `tests/claude-code/analyze-token-usage.py`.
- Behavioural evals live in a separate repo, `prime-radiant-inc/superpowers-evals` (`docs/testing.md`).

## 9. Files most worth reading

Base URL: `https://github.com/obra/superpowers/blob/main/`

| Path                                                         | Lines | Last changed | Why                                                              |
| ------------------------------------------------------------ | ----- | ------------ | ---------------------------------------------------------------- |
| `skills/subagent-driven-development/SKILL.md`                | 339   | 2026-11-03   | Level-1 manager: rulings, four stops, model tiers, file handoffs |
| `skills/subagent-driven-development/references/fix-loop.md`  | 77    | 2026-11-03   | Bounded loop, escalation, adjudication at the cap                |
| `skills/subagent-driven-development/task-reviewer-prompt.md` | 209   | 2026-11-03   | Diff-scoped reviewer with calibration                            |
| `skills/subagent-driven-development/re-review-prompt.md`     | 116   | 2026-11-03   | Re-review that cannot wander                                     |
| `skills/subagent-driven-development/implementer-prompt.md`   | 154   | 2026-08-12   | Status contract, short return                                    |
| `skills/executing-plans/SKILL.md`                            | 323   | 2026-11-03   | Light path: one context, one review, one fix pass                |
| `skills/writing-plans/SKILL.md`                              | 204   | 2026-09-25   | Plan format, right-sizing, Interfaces blocks                     |
| `skills/brainstorming/SKILL.md`                              | 316   | 2026-11-03   | When to ask or decide, sizing, builder check                     |

## 10. Weak points and red flags

- **Heavy process on small work.** `using-superpowers` demands a skill at "even a 1% chance"; the `brainstorming` description says "MUST use this before any creative work"; the HARD-GATE needs doc approval for small changes.
- **Up to four human touchpoints per feature**, and the finish menu always asks. This is more than "key decisions only".
- **Token-heavy by its own numbers.** SDD pays an implementer and a reviewer for every task, and the controller is the costliest seat. Five rounds per task is a high cap for your pain point.
- **Implementer is told "Don't guess or make assumptions"**, which pushes questions up to the controller.
- **Decision log is not durable.** The ledger is deleted at the end; rulings survive only in a chat message.
- **Stale or inconsistent parts:**
  - README still says "complete code" tasks and "two-stage review", and lists a discard option the finish menu no longer offers.
  - `requesting-code-review/SKILL.md` uses `HEAD~1` and "Never skip review because it's simple", contradicting SDD.
  - `code-reviewer.md` has no model field.
- **Reviewer relies on the implementer's test evidence.** It is told to distrust the report but not to re-run the suite.
- **`brainstorming` is unstable.** It was rebuilt in 7.0.0 and retuned twice after complaints about too many questions.
- **Helpers are bash scripts.** Windows path fixes landed only in 7.0.2.
- **`receiving-code-review` is over-prescriptive** (it bans any thanks).
