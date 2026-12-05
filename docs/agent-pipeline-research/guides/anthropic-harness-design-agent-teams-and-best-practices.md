# Anthropic: harness design for long-running applications, agent teams and Claude Code best practices

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent fetched the pages named below and answered a fixed list of questions about them. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

All three pages fetched (HTTP 200). Page 1 is from a non-preapproved source, so its wording is paraphrased with at most one short quote. The fallback for page 3 was not needed.

URLs read:

- https://www.anthropic.com/engineering/harness-design-long-running-apps
- https://code.claude.com/docs/en/agent-teams.md
- https://code.claude.com/docs/en/best-practices.md (first 39,938 of 52,474 characters verbatim; the rest is a model-generated summary, flagged below)

## a) Anthropic engineering post (page 1)

**Metadata:** Published Mar 24, 2026. Author: Prithvi Rajasekaran (Labs team), under Engineering.

**Architecture (full-stack version, Opus 4.5 era):**

- **Planner:** takes a 1-4 sentence prompt and expands it into a full product spec. It is told to be ambitious about scope and to stay at product context and high-level technical design, because early errors in granular detail would cascade. It also weaves AI features into the spec. It had access to the frontend design skill.
- **Generator:** builds in sprints, one feature at a time, on React, Vite, FastAPI, and SQLite (later PostgreSQL). It self-evaluates at the end of each sprint before handing off to QA. It has git.
- **Evaluator:** uses Playwright MCP to click through the running app like a user. It tests UI, API endpoints, and database state, then grades each sprint against the contract and four criteria: product depth, functionality, visual design, and code quality. Each criterion has a hard threshold. If any one falls below it, the sprint fails and the generator gets detailed feedback.
- **Sprint contract:** before each sprint, the generator proposes what it will build and how success will be verified. The evaluator reviews that proposal. They iterate until they agree, and only then does code get written. Sprint 3 alone had 27 criteria.
- **Handoffs:** agents communicate through files. One writes a file, the other reads it and replies in that file or in a new one. The page does not name specific handoff files beyond the contract and the feedback.

**Frontend experiment (earlier):**

- Four criteria: design quality, originality, craft, functionality. Design and originality were weighted more heavily.
- Evaluator calibrated with few-shot examples that include detailed score breakdowns.
- 5 to 15 iterations per generation. Full runs took up to four hours. Scores improved and then plateaued.
- Each iteration, the generator chose to refine the current direction or pivot to a new aesthetic.

**Evaluator tuning and failure modes:**

- Out of the box, Claude is a poor QA agent. It found real issues, then talked itself into approving anyway.
- It tested superficially and missed subtle, deeply nested bugs.
- Tuning loop: read the evaluator's logs, find where its judgment diverged from the author's, update the QA prompt. Several rounds were needed.
- Self-evaluating generators skew positive. A standalone evaluator is still generous toward LLM output, but it is more tractable to tune to be skeptical.

**Iterations and stopping:** the sprint loop runs until the sprint passes the contract criteria and thresholds. The page gives no explicit iteration cap for the full-stack version. The frontend loop ran 5 to 15 iterations.

**Cost and duration figures (all of them):**

- Retro game maker, Opus 4.5: Solo 20 min, $9. Full harness 6 hr, $200. The page says the harness was "over 20x more expensive."
- DAW, updated harness on Opus 4.6 (per-phase table):
  - Planner: 4.7 min, $0.46
  - Build round 1: 2 hr 7 min, $71.08
  - QA round 1: 8.8 min, $3.24
  - Build round 2: 1 hr 2 min, $36.89
  - QA round 2: 6.8 min, $3.09
  - Build round 3: 10.9 min, $5.88
  - QA round 3: 9.6 min, $4.06
  - Total: 3 hr 50 min, $124.70 (the text rounds this to "about 4 hours and $124")
- No cost is given for the frontend runs beyond the 4-hour duration.

**What was removed when the stronger model arrived:**

- Context resets were dropped. Sonnet 4.5 had "context anxiety," but Opus 4.5 largely removed that behavior. The run became one continuous session with automatic compaction.
- With Opus 4.6, the sprint construct was removed entirely. The planner and evaluator were kept. Without the planner, the generator under-scoped.
- The evaluator moved from per-sprint grading to a single pass at the end of the run.
- The author first cut the harness radically, which lost performance. The method that worked was removing one component at a time.

**General rule:** every harness component encodes an assumption about what the model can't do alone. Those assumptions should be stress-tested, because they can be wrong or go stale as models improve. The page quotes the principle "find the simplest solution possible, and only increase complexity when needed." On a new model, re-examine the harness and strip what is no longer load-bearing.

**When an evaluator is worth its cost:** "It is worth the cost when the task sits beyond what the current model does reliably solo." For tasks within the generator's solo capability, the evaluator is "unnecessary overhead." That boundary moves as models improve.

## b) Agent teams docs (page 2)

- **Status:** experimental and disabled by default. Enable with `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` set to `1` in settings.json `env` or the shell. Teammates are not spawned in `-p` or Agent SDK sessions.
- **Lead and teammates:** the lead is the main session. It coordinates, assigns, and synthesizes. Each teammate is a separate Claude Code instance with its own context window. Teammates message each other directly, and you can message any teammate directly.
- **Task list:** tasks are pending, in progress, or completed. Tasks can depend on others and show as blocked. Teammates don't self-claim blocked tasks, but they can be assigned. The lead can assign tasks, or a teammate can self-claim the next unassigned, unblocked task. Claiming uses file locking.
- **Communication:** messages are delivered automatically. Each agent has a JSON mailbox at `~/.claude/teams/{team-name}/inboxes/{agent-name}.json`. When a teammate goes idle, it notifies the lead with its final answer.
- **Plan approval:** a teammate spawned while the lead is in plan mode plans first and sends a plan approval request. If the teammate's permission mode is unchanged, the plan is approved automatically with no lead review. If you switch the teammate to plan mode yourself, the lead reviews the plan.
- **Hooks:** `TeammateIdle` (exit 2 keeps the teammate working), `TaskCreated` (exit 2 blocks creation), `TaskCompleted` (exit 2 blocks completion).
- **Display:** in-process, or split panes in tmux or iTerm2 (`teammateMode`).
- **Team size and tasks:** start with 3 to 5 teammates. The lead should create 5 to 6 tasks per teammate. Example: 15 independent tasks with 3 teammates is a good start. Token cost scales linearly with teammates, and returns diminish.
- **Task sizing:** tasks should be self-contained units with a clear deliverable, such as a function, a test file, or a review. Too small has coordination overhead, and too large risks wasted effort.
- **File conflicts:** each teammate should own a different set of files. Two teammates editing one file leads to overwrites.
- **Start with** research and review tasks.
- **Teams vs subagents:** subagents suit focused tasks where only the result matters, and they cost less because results are summarized back. Teams suit work that needs discussion and coordination. Sequential tasks, same-file edits, and heavily dependent work are better in a single session or with subagents.
- **Token cost:** the page says teams use "significantly more tokens than a single session." For routine tasks, a single session is more cost-effective.
- **Limitations:** `/resume` and `/rewind` do not restore in-process teammates. Task status can lag. Shutdown can be slow. One team per session. No nested teams; only the lead manages the team. No background subagents from in-process teammates. The lead cannot be changed. No per-teammate permission mode at spawn. Split panes require tmux or iTerm2.

## c) Claude Code best practices (page 3)

Note: items marked (summary) come from the model-generated summary of the truncated tail, not verbatim text.

- **Verification:** "Give Claude a check to run" that returns pass or fail (a test file, build exit code, linter, diff script, or browser screenshot). Options range from a prompt ("keep going until they pass"), to `/goal` (checked by a separate model after each turn), to a `Stop` hook (exit code 2 blocks the stop, with a cap of eight consecutive blocks, adjustable via `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`), to `/code-review` in a fresh subagent. Always ask for evidence, such as the command and its output.
- **Deterministic vs non-deterministic:** CLAUDE.md and prompts are guidelines. Hooks, deny rules, and managed settings are enforced by the harness. If you keep adding emphasis to a CLAUDE.md line and it is still missed, move it to a hook.
- **Explore-plan-code:** not covered in the verbatim text or the summary. The closest material is "Brainstorm with Claude first": Claude interviews you, writes SPEC.md, then a fresh session builds from it.
- **CLAUDE.md:** include the verification commands (test, typecheck, single-test run), misleading code patterns, undiscoverable decisions, and anything corrected twice. Exclude anything Claude can find by reading the repo. Test: "Could it find this by reading the code? Would it actually go and look?" If both are yes, leave it out. The memory guide recommends staying under 200 lines. Use `/init` to generate, `/doctor` to suggest cuts, and `/doctor prompt-audit` to flag problems. Personal preferences go in CLAUDE.local.md. Path-specific rules go in `.claude/rules/` with a `paths:` filter. Team procedures go in skills, with `disable-model-invocation: true` for side-effect workflows.
- **Subagents for investigation:** they pay off for parallel work, for keeping long output out of the main context, for a fresh reviewer, and for restricted tools. Their cost is mostly tokens, and a fresh subagent can be slower because it must gather context. Use `model: haiku` for simple jobs. A reviewer agent can be limited with `tools: Read, Grep, Glob`. The page says this limit is enforced by Claude Code.
- **Writer/reviewer with fresh context (summary):** one session writes, and a second session with fresh context reviews without seeing the reasoning. The page calls this "the easiest independent reviewer you can get." Verbatim, the page has a reviewer prompt that says to "skip style."
- **Headless and fan-out:** `claude -p`, with `--bare`, `--allowedTools`, `--permission-mode dontAsk`, `--output-format json`, `--max-turns`, and `--max-budget-usd`. Example loop over files with `--max-turns 20`, and the advice to test on three files first. `claude -w` starts a session in a git worktree. `/batch` splits a change into 5 to 30 units, each in its own worktree (summary).
- **Failure patterns:** verbatim, the page lists four: Claude built something different from what you had in mind; Claude said it was done when it wasn't, usually with no way to check; Claude did something that must never happen; Claude got it right but took too much time, tokens, or prompts. It also advises that after two failed corrections, run `/clear` and write a better prompt. The summary adds a table of outdated habits: IMPORTANT or ALL CAPS, "think hard", and "keep going, don't be lazy".
- **Ask vs proceed:** verbatim, the page advises that a missing piece of context is cheap to correct while you are watching, but unattended runs need the goal, limits, and permissions defined up front. Keep a person in the loop for irreversible steps such as merges and deploys. The example release skill says "If not, stop and ask." The summary says the page gives no general rule for when Claude should stop and ask a clarifying question.

No other pages were fetched. No links were followed.
