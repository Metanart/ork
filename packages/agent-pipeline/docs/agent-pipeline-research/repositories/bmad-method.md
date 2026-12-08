# bmad-code-org/BMAD-METHOD

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent read the repositories through the GitHub API on their default branches; nothing was cloned or run. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Read on `main` of `bmad-code-org/BMAD-METHOD` (v7.2.0, released 2026-12-03). The repo was restructured in v7: the v6 names you asked about (scrum master agent, sprint planning, create-story, "quick flow") are not found on `main`. v6 lives on branch `V6.12`, which I did not read. All paths below are under `skills/method/` unless they start with `docs/` or `skills/`.

## 1. What it is, end to end

A set of skills and persona agents over a file-based "ticket tree" (Program > Initiative > Epic > Story). `docs/start/how-bmad-works.md` names four activities, not a fixed sequence:

- **Clarify:** `bmad-agent-analyst` (briefs, research).
- **Plan:** `bmad-agent-pm` (PRD), `bmad-agent-ux-designer`, `bmad-agent-architect`, and `bmad-agent-po` ("Sofia"), who writes the epic ticket, slices stories and runs the board.
- **Build and verify:** `bmad-build` (interactive, one story), `bmad-build-auto` (unattended, one ticket), `bmad-code-review`, `bmad-walkthrough`, `bmad-qa-generate-e2e-tests`; `bmad-agent-dev` ("Amelia") picks among them.
- **Learn:** `bmad-retrospective` gives a whole-epic verdict, then Sofia closes or replans.

## 2. Mapping to the three levels

- **Level 0 (epic):** planning is `bmad-agent-po/workflow.md` plus `references/spec.md`, `slice.md`, `replan.md`, `validate.md`. Supervision is only `bmad-agent-dev/references/unattended.md` (a 40-line loop: next ready ticket, start worker, read plan status, repeat) and `bmad-retrospective/workflow.md`.
- **Level 1 (task):** `bmad-build/` and `bmad-build-auto/` (clarify, plan, implement or delegate, review, triage). This is the closest match to your design.
- **Level 2 (roles):** there are no standing coder/tester/reviewer agents. The implementer is a context-free subagent given only the plan (`implementation_handoff` in `bmad-build/customize.toml`). Reviewers are "lens" prompts in the same file and `review-prompts/`.
- **Missing:** a single agent that both plans and supervises an epic. The real epic orchestrator is the external `bmad-loop` repo (not read). No tester role or test-first step; QA architect is a separate `bmad-tea` module.

## 3. Scaling by task size

- `bmod-method/help/routing.toml`: typo-size edits use no skill; one bounded story goes to `bmad-build`; multi-story work goes to PM/PO.
- Inside `bmad-build`, `route_selection` (`customize.toml`) estimates changed lines after planning: 100 or fewer is `oneshot` (same session, minimal plan, no approval stop, one "quick" reviewer); otherwise `full` (plan approval, implementer subagent, review).
- Review depth is `none`/`quick`/`thorough`; `bmad-build` and `bmad-build-auto` default to `quick`, `bmad-code-review` to `thorough`.
- Planning depth follows "stakes" (hobby/internal/launch/regulated) in `bmad-agent-po/references/spec.md`.

## 4. Decision rights

- **Rule by category, not severity.** Sofia gives her own pick only on slicing, ordering and board mechanics, and "never on open product or UX decisions" (`bmad-agent-po/customize.toml` principles; `slice.md` "One message, then revise").
- **Markers.** Mechanics gaps become `Assumption:` lines; product gaps become `Open question:` lines (`bmad-agent-po/workflow.md` "How Sofia works"). Assumptions still need user confirmation (`references/ticket.md`).
- **Investigate before asking.** `bmad-build/step-02-plan.md` forbids asking during investigation; leftovers are batched into one numbered Open Questions stop, then one plan checkpoint.
- **Unattended.** `bmad-build-auto` never asks; it halts `blocked` with a named condition such as `intent gap` (17 conditions listed in `docs/reference/autonomous-loop-contract.md`).
- **Done.** A build ends at `built`; only the human marks done.
- **Decision logs.** Append-only `.memlog.md` per container (`spec.md` "Memory and derivation"), dated `Decision:` lines in ticket Notes, and `validate.md` says not to re-raise suggestions already declined in a `Decision:` line.

## 5. Review and verification

- **Who and with what.** Context-free subagents read the diff from a temp file (never pasted). Quick: one reviewer with plan and repo rules. Thorough: four lenses (bare diff; edge cases; test gaps; intent alignment with the frozen intent only).
- **Filtering.** Reviewers assign no severity. The orchestrator verifies each claim in code, gives one verdict (`high`/`medium`/`low`/`false`/`maybe-false`), rejects `false` and unlikely `low` whose fix adds complexity, groups by root cause, then routes to `intent_gap`, `bad_plan`, `patch` or `defer` (`bmad-build/step-04-review.md` "Classify"; best wording in `bmad-code-review/step-03-triage.md`).
- **Loops.** Patches go back to the same implementer with narrow tests only. `review_loop_iteration` caps plan-level loopbacks at 5, then escalates (interactive) or halts `blocked` as non-convergence (auto). Findings already in the triage log are carried, not re-verified.
- **Stop rule.** `bmad-agent-dev/references/review.md`: real findings on a third pass point at a weak spec, not at more review. `bmad-build-auto/step-04-review.md` recommends a follow-up pass only after a patched `high` or two patched `medium`.

## 6. Handoffs

- Container ticket (`epic-<slug>.md`), `tickets.toml` (build order, `after`, `risk`, `hitl`, `plan_checkpoint`, `done_checkpoint`), story file (`bmad-agent-po/assets/story-template.md`).
- The plan file `story-<slug>-plan.md` (`bmad-build/plan-template.md`): status frontmatter, a frozen intent block, Code Map, tasks, Plan Change Log, Review Triage Log.
- `deferred-work.md` or a `deferred:` list in plan frontmatter; `## Auto Run Result`; a `.patch` file saved on an intent-gap halt.

## 7. Cost controls

- Model per agent: not found. The only rule is that review subagents run at the session's model capability.
- Sizes: plan target 900-1600 tokens; about 500 changed lines per session; diffs over about 3000 lines are chunked.
- Hygiene: fresh chat per specialist and per story; one step file loaded at a time; subagents return short summaries; the handoff must not restate the plan; tickets are read instead of their sources.

## 8. Evidence of quality

- Evals exist for build, build-auto, code-review, PO and retrospective (`evals/method/*/cases.json`, rubric-graded); the dev agent has trigger evals only. Whether evals run in CI: not verified.
- Pytest covers scripts only; `AGENTS.md` says not to test prompt prose.
- Changelog is detailed with PR links. Churn is high: v7.0.0 on 2026-11-29, v7.2.0 on 2026-12-03, and most key files changed that day.

## 9. Files most worth reading

All URLs are `https://github.com/bmad-code-org/BMAD-METHOD/blob/main/` plus the path.

| Path                                                    | Lines | Last changed | Why                                            |
| ------------------------------------------------------- | ----- | ------------ | ---------------------------------------------- |
| `skills/method/bmad-build/step-04-review.md`            | 109   | 2026-12-03   | Triage, routing and the loop cap               |
| `skills/method/bmad-code-review/step-03-triage.md`      | 98    | 2026-11-11   | Clearest verify-then-grade wording             |
| `skills/method/bmad-build/customize.toml`               | 197   | 2026-12-03   | Size rule, implementer handoff, lens prompts   |
| `skills/method/bmad-build/step-02-plan.md`              | 73    | 2026-12-03   | Investigate first, one batched question stop   |
| `skills/method/bmad-build/plan-template.md`             | 114   | 2026-12-03   | The handoff artifact with frozen intent        |
| `docs/reference/autonomous-loop-contract.md`            | 195   | 2026-12-03   | Exit states and orchestrator duties            |
| `skills/method/bmad-agent-po/references/slice.md`       | 129   | 2026-12-03   | Epic to stories, who decides what              |
| `skills/method/bmad-agent-dev/references/unattended.md` | 40    | 2026-11-19   | Epic supervision loop and blocked-run handling |

## 10. Weak points and red flags

- **Not standalone.** Prompts are Jinja templates rendered by `render_skill.py` via `uv`, and depend on `tickets.py` (about 169 KB). Reuse means copying ideas, not files.
- **Forced findings.** The "Blind Hunter" lens sets a minimum finding count and forbids an empty list, which manufactures noise for triage to remove.
- **Expensive loops.** A `bad_plan` finding reverts the code and re-derives it, up to 5 times, and the prompt says to prefer `bad_plan` over `patch` when in doubt.
- **Thorough review is costly.** Four same-tier reviewers; the repo itself says it can take half an hour or longer.
- **Escalation is still frequent.** Managers never decide product questions, each story is approved by the user by default, and interactive code review has several numbered-menu halts.
- **Heavy for solo work.** EARS clauses and REQ/INV/OKR/CAP ID tracing run through every artifact.
- **Wording and duplication.** `bmad-build/workflow.md` uses "NEVER/ALWAYS/NO EXCEPTIONS" blocks against the repo's own authoring bar, and review prompts are copied into three skills with small drift.
