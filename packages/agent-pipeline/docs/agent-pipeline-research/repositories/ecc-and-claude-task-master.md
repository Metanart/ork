# affaan-m/ECC and eyaltoledano/claude-task-master

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent read the repositories through the GitHub API on their default branches; nothing was cloned or run. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Method: read-only via `gh api` on the default branch (`main`) of both repos, 2026-12-05. Dates are the committer date of the last commit touching the path. I read the files named below in full or in large part; where I only skimmed or grepped I say so. Nothing was cloned, run or written.

---

## A. affaan-m/ECC

**1. What it is, end-to-end flow.** A very large Claude Code plugin (also packaged for Codex, Cursor, Kiro, OpenCode etc.): 72 agents, ~330 skills, ~100 commands, ~28 hook entries, 6,756 files. Last commit on main 2026-11-20. The delivery flow relevant here is the `orch-*` family: `skills/orch-pipeline/SKILL.md` defines Intake → Research → Plan → (Scaffold) → TDD implement → Review → Commit, each phase delegated to an existing agent, with two human gates (plan approval, commit confirmation). `workflows/orch-review.workflow.js` is a coded port of the Review phase only.

**2. Mapping to three levels.**

- Epic level: `skills/blueprint/SKILL.md` (objective → one-PR-sized steps, dependency graph, cold-start brief per step, model tier per step, plan file in `plans/`); `skills/story-lifecycle/SKILL.md` (file ledger epic → stories → sprint in `.stories/`); `commands/epic-*.md` + `scripts/github-coordination.js` (GitHub-issue state: claim, decompose, validate, review, labels); `commands/plan-prd.md`, `commands/plan.md` (PRD → `.claude/plans/*.plan.md`).
- Task level: `skills/orch-pipeline/SKILL.md` plus five thin wrappers (`orch-add-feature`, `orch-fix-defect`, `orch-change-feature`, `orch-refine-code`, `orch-build-mvp`).
- Roles: `agents/planner.md`, `architect.md`, `code-architect.md`, `code-explorer.md`, `tdd-guide.md`, `code-reviewer.md`, `security-reviewer.md`, `build-error-resolver.md`, language reviewers.
- Missing: no supervising epic agent (epic pieces are commands/skills the main session runs, and three overlapping epic systems exist); no separate tester vs coder (`tdd-guide` does both); no rule set for manager decision rights.

**3. Scaling by size.** Yes: `orch-pipeline` "Step 0 — Classify size". Four tiers (trivial/small/standard/large) scored on files touched, new dependency or contract, design ambiguity; highest signal wins; security trigger or public API forces at least standard. Trivial/small skip Research and Plan (so Gate 1 never fires) and go straight to implement → review → commit. The model classifies and states the tier in one line so the user can override. `skills/blueprint` also refuses single-PR tasks.

**4. Decision rights.** No rule separating routine from key decisions: not found. What exists: `orch-pipeline` § "The two gates" (described as "gated, not autonomous"; everything between gates runs without stopping); `commands/plan.md` waits for confirmation; `skills/loop-design-check/SKILL.md` Action 2 row 4 and "red lines" (settle all clarifications before launch; acceptance stays with the human); `skills/context-and-decisions/SKILL.md` § "ADR Handoff" (hard-to-reverse decisions get an ADR, routine/reversible ones do not); `agents/planner.md` just says to ask clarifying questions if needed, unbounded.

**5. Review and verification.** `agents/code-reviewer.md`: reviews the git diff plus surrounding code; reports only at >80% confidence; a four-question "Pre-Report Gate"; HIGH/CRITICAL need snippet, failure scenario and why guards miss it, else demote; explicit list of common false positives; zero findings is a valid result; verdict Approve / Warning / Block by severity. `workflows/orch-review.workflow.js` enforces part of this in code: JSON schema requires `proof` for HIGH/CRITICAL, findings are deduplicated across reviewers by normalised evidence snippet, each unique HIGH/CRITICAL goes to an independent verifier, only MEDIUM/LOW and confidently refuted (≥0.8) findings become advisory; a failed reviewer makes the verdict fail closed. Security reviewer runs only when a regex trigger matches. Loop limits: none in `orch-pipeline`; `skills/santa-method/SKILL.md` caps fix/re-review at 3 then escalates; `agents/loop-operator.md` escalates after two checkpoints without progress.

**6. Handoffs and state.** `orch-pipeline`: the plan `task_list` is the only handoff. `story-lifecycle`: markdown epic/story/sprint files, story status `todo → in-progress → review → done` forward-only, all writes through `skills/story-lifecycle/scripts/ledger.js` (locks, ID allocation, atomic batches; 526 lines, not read). `epic-*`: coordination block in the issue body, `coordination:*` labels, SQLite cache (`config/github-native-coordination.json`). `rules/common/agents.md` § "Delegation Completion Contract": the final message is the deliverable, whoever delegates collects, no re-delegation of single-agent work.

**7. Cost controls.** Models in frontmatter: opus — `planner`, `architect`, `spec-miner`, `healthcare-reviewer`; haiku — `comment-analyzer`, `conversation-analyzer`, `doc-updater`, `docs-lookup`, `opensource-forker`, `opensource-packager`; the other 62 sonnet (including code-reviewer, security-reviewer, tdd-guide, build-error-resolver). Prompt-level rules: `rules/common/performance.md`, `docs/token-optimization.md` (sonnet default, haiku subagents, compact at phase boundaries, <10 MCP servers), `commands/model-route.md`. Code-level: `scripts/hooks/ecc-context-monitor.js` (PostToolUse warnings at context 35%/25% remaining, cost $5/$10/$50, 20 files touched, 5 identical tool calls); `scripts/hooks/suggest-compact.js` (tool-count and token thresholds); `scripts/hooks/context-gate.js` (opt-in: at ≥90% orders a checkpoint file and session close); `scripts/hooks/cost-tracker.js` (Stop hook → `~/.claude/metrics/costs.jsonl`). All of these inject text; none hard-blocks on budget. No hook caps review rounds or subagent count.

**8. Evidence of quality.** Large JS test suite (hundreds of files under `tests/`), mostly for hooks, scripts and installers. Prompt "tests" are text assertions, e.g. `tests/ci/code-reviewer-false-positive-guard.test.js` checks that headings and phrases exist. `skills/skill-comply/` is a real behavioural harness (generates scenarios, runs `claude -p`, classifies tool traces) but I found no stored results for the orch agents. Key dates in section 9; the six core agents all share 2026-07-26 (bulk edit).

**9. Files most worth reading.**

| Path                                                                                                                   | Lines | Changed    | Why                                                                           |
| ---------------------------------------------------------------------------------------------------------------------- | ----- | ---------- | ----------------------------------------------------------------------------- |
| [skills/orch-pipeline/SKILL.md](https://github.com/affaan-m/ECC/blob/main/skills/orch-pipeline/SKILL.md)               | 121   | 2026-09-27 | Size classifier, phase mask per tier, two gates: a compact task-level manager |
| [workflows/orch-review.workflow.js](https://github.com/affaan-m/ECC/blob/main/workflows/orch-review.workflow.js)       | 298   | 2026-09-24 | Review filtering in code: schema, dedup, verifier, blocking vs advisory       |
| [agents/code-reviewer.md](https://github.com/affaan-m/ECC/blob/main/agents/code-reviewer.md)                           | 323   | 2026-07-26 | Best noise-reduction text: confidence gate, proof rule, false-positive list   |
| [skills/loop-design-check/SKILL.md](https://github.com/affaan-m/ECC/blob/main/skills/loop-design-check/SKILL.md)       | 143   | 2026-09-27 | Machine-decidable done criteria, retry cap, front-loaded questions            |
| [skills/blueprint/SKILL.md](https://github.com/affaan-m/ECC/blob/main/skills/blueprint/SKILL.md)                       | 97    | 2026-10-01 | Epic plan shape: one-PR steps with self-contained briefs and model tier       |
| [rules/common/agents.md](https://github.com/affaan-m/ECC/blob/main/rules/common/agents.md)                             | 68    | 2026-10-10 | Delegation completion contract for nested agents                              |
| [skills/story-lifecycle/SKILL.md](https://github.com/affaan-m/ECC/blob/main/skills/story-lifecycle/SKILL.md)           | 385   | 2026-10-11 | Epic/story file formats and a one-way status machine                          |
| [scripts/hooks/ecc-context-monitor.js](https://github.com/affaan-m/ECC/blob/main/scripts/hooks/ecc-context-monitor.js) | 325   | 2026-11-18 | Pattern for cost/context/loop thresholds in a hook                            |

**10. Weak points.**

- Role inflation: 72 agents, 20+ near-identical language reviewers, plus marketing, SEO, homelab, chief-of-staff. Three overlapping orchestration families (`orch-*`, `multi-*` which needs an external `ccg-workflow` runtime, `prp-*`/`feature-dev`) and three epic systems.
- Internal inconsistencies: `workflows/README.md` says the verifier defaults to refuted on uncertainty, the script keeps uncertain findings blocking; agent count is 69 in `rules/common/agents.md`, 72 elsewhere; `docs/token-optimization.md` recommends haiku for all subagents while planner/architect pin opus.
- Token-heavy: every agent carries a six-line "Prompt Defense Baseline"; `tdd-guide` demands 80% coverage, unit+integration+E2E and eight edge-case classes on every task; Research phase mandates GitHub/registry/web search; ~28 hook entries spawn node on tool calls.
- The fail-closed verifier and "resolve all CRITICAL/HIGH" with no round cap can lengthen review loops, the opposite of the developer's goal.
- No decision-rights model; trivial tasks still stop at the commit gate.

---

## B. eyaltoledano/claude-task-master

**1. What it is, end-to-end flow.** A Node CLI + MCP server (`task-master-ai` 0.43.1) that keeps a task database and calls an LLM for planning steps. Flow: write a PRD (`.taskmaster/docs/prd.md`) → `parse-prd` produces top-level tasks → `analyze-complexity` scores them → `expand` creates subtasks → agent loops `next` → `show` → implement → `update-subtask` (notes) → `set-status`. Optional: `autopilot` (coded TDD state machine per subtask) and `loop` (runs `claude -p` N times, one task per iteration). Last commit on main 2026-04-23; the planning prompts date from late 2025.

**2. Mapping to three levels.**

- Epic level: PRD templates `assets/example_prd.txt`, `assets/example_prd_rpg.txt`; `src/prompts/parse-prd.json`; tags (separate task lists per branch/phase, `docs/task-structure.md`); `packages/claude-code-plugin/agents/task-orchestrator.md` (reads the queue, finds unblocked tasks, deploys executors in parallel, re-plans on completion).
- Task level: `src/prompts/analyze-complexity.json`, `src/prompts/expand-task.json`, `update-task.json`, `scripts/modules/task-manager/scope-adjustment.js` (scope up/down, not read).
- Roles: only `task-executor.md` and `task-checker.md`.
- Missing: no requirements/spec-writing agent (the human writes the PRD); a task "spec" is just `details` + `testStrategy` strings; no architect, tester, code or security reviewer; nothing about PRs or merging in the agent files.

**3. Scaling by size.** Yes, and it is the most reusable part. `analyze-complexity` asks the LLM for a 1–10 score, recommended subtask count, an expansion prompt and reasoning per task; report saved to `.taskmaster/reports/task-complexity-report[_tag].json`. Code then decides: threshold default 5 (`analyze-task-complexity.js`), buckets <5 / 5–7 / ≥8; `expand-task.js` takes subtask count from explicit flag, else the report, else config `defaultSubtasks` (5), else 3, and switches to the report's expansion prompt. `recommendedSubtasks: 0` means no expansion. Nothing changes the process (review depth, agents) by score: it only controls decomposition.

**4. Decision rights.** `task-orchestrator.md` § "Decision Framework → When to escalate": circular dependencies, critical blockers across tasks, ambiguous requirements, resource conflicts between executors; § "Error Handling": ask the user on task ambiguity. `task-executor.md` § "Key Principles": ask when requirements are ambiguous. No rule for which decisions the agent takes alone, no product/architecture distinction. The loop preset (`packages/tm-core/src/modules/loop/presets/default.ts`) has the agent emit a blocked marker with a reason, which stops the loop in code.

**5. Review and verification.** `task-checker.md` (sonnet): checks tasks in `review` status against task details and `testStrategy`, runs build/tests, returns a YAML report with PASS / PARTIAL / FAIL and a 1–10 score; FAIL returns the task to `pending` for the executor. No confidence or severity filter, no round cap. Its read-only rule is prompt text only; the frontmatter restricts no tools. Stronger verification is in code: `workflow-orchestrator.ts` rejects a RED completion without test results, rejects GREEN with any failure, treats RED with zero failures as already implemented, and counts attempts per subtask (`autopilot start --max-attempts`, default 3). Test counts are passed in by the agent as JSON (`autopilot complete --results`), so they are self-reported.

**6. Handoffs and state.** `.taskmaster/tasks/tasks.json`, tagged; task fields `id, title, description, status, dependencies, priority, details, testStrategy, subtasks`; one level of subtasks, addressed `parent.sub`; statuses include pending, in-progress, review, done, deferred, cancelled, blocked. Newer type file (`packages/tm-core/src/common/types/index.ts`) adds optional `acceptanceCriteria`, `relevantFiles`, `scopeBoundaries`, `complexity`, `metadata`. Dependencies may only point to lower IDs (prompt rule) and are checked by `validate-dependencies`/`fix-dependencies`. `find-next-task.js`: subtasks of in-progress parents first, then top-level tasks by priority, dependency count, ID. Progress notes are appended to subtasks via `update-subtask`; loop notes go to a progress file; autopilot state persists to a workflow state file.

**7. Cost controls.** Plugin agents: `task-orchestrator` opus, `task-executor` sonnet, `task-checker` sonnet. CLI model roles in `.taskmaster/config.json`: main, research, fallback, each with `maxTokens` and temperature (`assets/config.json` default is claude-3-7-sonnet for main and fallback, Perplexity sonar-pro for research). Enforced by code: MCP tool tiers via `TASK_MASTER_TOOLS` (core 7 tools / standard 14 / all 44+) to limit tool-definition context; loop iteration cap and one-task-per-iteration; autopilot max attempts; complexity analysis only on active tasks. No token or budget hooks for Claude Code.

**8. Evidence of quality.** 218 test files; by name, `tests/unit/prompts/expand-task-prompt.test.js`, `prompt-migration.test.js`, `parse-prd*.test.js`, a snapshot of loop presets. These test template rendering and schemas, not output quality (files not opened); no evals found. Prompt metadata still carries placeholder dates (2024-01-01, version 1.0.0).

**9. Files most worth reading.**

| Path                                                                                                                                                                                                                      | Lines | Changed    | Why                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---------- | --------------------------------------------------------------------------------------- |
| [src/prompts/parse-prd.json](https://github.com/eyaltoledano/claude-task-master/blob/main/src/prompts/parse-prd.json)                                                                                                     | 63    | 2025-10-30 | PRD → dependency-ordered tasks; schema and guidelines                                   |
| [src/prompts/analyze-complexity.json](https://github.com/eyaltoledano/claude-task-master/blob/main/src/prompts/analyze-complexity.json)                                                                                   | 51    | 2025-11-14 | Score + subtask count + expansion prompt per task                                       |
| [src/prompts/expand-task.json](https://github.com/eyaltoledano/claude-task-master/blob/main/src/prompts/expand-task.json)                                                                                                 | 85    | 2025-11-03 | Subtask generation, three variants chained to the complexity report                     |
| [packages/claude-code-plugin/agents/task-orchestrator.md](https://github.com/eyaltoledano/claude-task-master/blob/main/packages/claude-code-plugin/agents/task-orchestrator.md)                                           | 130   | 2025-10-11 | Dependency-driven dispatch, assignment template, escalation list                        |
| [packages/claude-code-plugin/agents/task-checker.md](https://github.com/eyaltoledano/claude-task-master/blob/main/packages/claude-code-plugin/agents/task-checker.md)                                                     | 161   | 2025-10-11 | Spec-based verification with PASS/PARTIAL/FAIL                                          |
| [packages/tm-core/src/modules/workflow/orchestrators/workflow-orchestrator.ts](https://github.com/eyaltoledano/claude-task-master/blob/main/packages/tm-core/src/modules/workflow/orchestrators/workflow-orchestrator.ts) | 699   | 2025-11-12 | TDD phases and attempt limit enforced as a state machine                                |
| [scripts/modules/task-manager/find-next-task.js](https://github.com/eyaltoledano/claude-task-master/blob/main/scripts/modules/task-manager/find-next-task.js)                                                             | 138   | 2025-05-16 | Deterministic "what next" from dependencies and priority                                |
| [assets/example_prd_rpg.txt](https://github.com/eyaltoledano/claude-task-master/blob/main/assets/example_prd_rpg.txt)                                                                                                     | 511   | 2025-10-08 | PRD template built so that capabilities, modules and dependency layers parse into tasks |

**10. Weak points.**

- Stale: main untouched since 2026-04-23, core prompts about a year old, default model in `assets/config.json` is Claude 3.7 Sonnet, `docs/task-structure.md` from mid-2025 and partly superseded. Recent commits redirect docs to a hosted product ("Hamster"), suggesting focus moved.
- Planning runs as separate LLM calls outside the Claude Code session (own provider keys or a Claude Code provider), an extra cost and a second place for context.
- `parse-prd` tells the model to add pseudo-code and implementation details to every task: token-heavy and likely to go stale against the code.
- Agent prompts are hype-styled ("elite", performance metrics nobody measures); `packages/claude-code-plugin/commands/auto-implement-tasks.md` and `smart-workflow.md` are aspirational prose with no mechanism.
- ~50 slash commands, most thin wrappers over CLI calls.
- No quality filter or round cap in `task-checker`; read-only is not enforced; autopilot test results are self-reported.
- No decision-rights model and no PR/review integration.

---

**Cross-cutting takeaways for the three-level design**

- Reuse directly: ECC's size classifier with phase mask (`orch-pipeline`), its reviewer noise filters and the coded dedup/verify step; task-master's complexity score → decomposition chain and its deterministic next-task selection; ECC's delegation completion contract.
- Neither repository has what the developer most needs: an explicit rule for which decisions managers take alone versus escalate, or a hard cap on review rounds tied to task size. The nearest material is `loop-design-check` (front-load questions, retry cap then escalate) and `santa-method` (cap of 3).
- Both enforce very little in code on the Claude Code side: ECC's hooks advise, task-master's enforcement lives in its own CLI state machine.
