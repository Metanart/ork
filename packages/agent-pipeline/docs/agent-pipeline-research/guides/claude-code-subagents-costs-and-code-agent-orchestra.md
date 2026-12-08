# Claude Code documentation on subagents and costs, and "The Code Agent Orchestra"

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent fetched the pages named below and answered a fixed list of questions about them. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Page 1 (sub-agents.md) was truncated at about 40k of 114k characters. Items marked [P1 summary] come from a model-written summary of the unread remainder, not verbatim text.

## a) Cost of subagents (P1, P2)

- **What a subagent's context starts with (P1):** Subagents "receive this system prompt plus basic environment details like the working directory, not the Claude Code system prompt." Explore and Plan start without CLAUDE.md and without the git status snapshot. [P1 summary] The initial context also holds the task message Claude writes, CLAUDE.md files, preloaded skills, and a sibling roster for named agents. Auto memory from the main conversation is not loaded.
- **Model per subagent (P1):** Set the `model` frontmatter field to `sonnet`, `opus`, `haiku`, `fable`, a full model ID, or `inherit`. Precedence: per-invocation `model` parameter, then the definition's `model` field, then `CLAUDE_CODE_SUBAGENT_MODEL`, then the main conversation's model. P2 suggests "specify `model: haiku`" for simple subagent tasks.
- **Token use of subagents (P1, P2):** P1 says each subagent "also sends its own requests, which count toward the same usage limits." P2 says every subagent "sends its own requests on top of the main conversation's." [P1 summary] "Each subagent spends tokens of its own while it runs."
- **Agent teams (P2):** Each teammate has its own context window. "Token usage scales with the number of active teammates and how long each one runs."
- **Reducing token use (P2):**
  - Delegate verbose work (tests, docs, logs) to subagents so "only a summary returns."
  - Choose a smaller model for subagents.
  - Agent teams: use Sonnet for teammates, keep teams small, keep spawn prompts focused, and shut down teammates when done.
  - Hooks: P2 gives a PreToolUse hook example that rewrites test commands to `tail -n 100`. It also says a hook can grep for `ERROR` so Claude sees only matching lines.
  - Keep instructions short: P1 says to keep subagent `description` fields brief. Combined descriptions over 15,000 tokens trigger a startup warning.
  - Skip CLAUDE.md with `omitClaudeMd: true` (P1 frontmatter table).
  - Limiting tools: P1 documents the `tools` and `disallowedTools` fields. P2 does not list tool limiting as a cost lever.
- **Multi-agent token figure (P2):** "Agent teams use approximately 7x more tokens than standard sessions when teammates run in plan mode." P2 also gives an enterprise average of about $13 per developer per active day, and $150-250 per developer per month. P1 gives no multiplier.

## b) Results, nesting, and resuming (P1)

- **Returning results (P1):** A subagent "does that work in its own context and returns only the summary." P2 says "only a summary returns to your main conversation." [P1 summary] Only the final report returns to the main context. Background results arrive as a completion notification in a later turn.
- **Nesting (P1):** A nested subagent "runs on the model of its parent" by default. [P1 summary] Subagents can spawn subagents up to three layers below the main conversation. `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` changes the limit, and `1` turns nesting off.
- **Resuming (P1, all [P1 summary]):** Each invocation creates a new instance. Resuming continues with the full prior history of tool calls, results, and reasoning. Claude resumes via `SendMessage`. Transcripts are kept about 30 days by default. Resuming is recommended when you will "continue later," or when a subagent hit its `maxTurns` limit. Use general-purpose or a custom subagent, since Explore and Plan may not return an ID.

## c) Addy Osmani, "The Code Agent Orchestra" (P3, March 26, 2026)

P3 is from a non-preapproved source, so the points here are paraphrased.

- **Quality gates:**
  - Plan approval: the lead reviews a teammate's plan before implementation starts.
  - Hooks: a `TaskCompleted` hook runs lint and tests, and a `TeammateIdle` hook checks that tests pass. If a hook fails, the agent keeps working.
  - A human-curated AGENTS.md, which the lead approves line by line.
- **Reviewer agent:** A permanent @reviewer teammate on Claude Opus 4.6, read-only, with lint, test, and security-scan tools only. It runs automatically on every task completion. The ratio is one reviewer per three or four builders.
- **Loop limits and reflection:** Each teammate gets `MAX_ITERATIONS=8`. Before each retry, a reflection prompt asks what failed and what specific change would fix it.
- **Token budgets and kill criteria:** Set hard per-agent budgets, for example Frontend 180k and Backend 280k tokens. At 85% of budget, auto-pause and notify the lead. If stuck for 3+ iterations on the same error, kill the agent and reassign to a fresh one. The Ralph Loop section also says to set hard limits on iterations, time, and tokens.
- **Stuck after N attempts:** Kill and reassign after 3+ iterations on the same error. Retries are capped at 8 per teammate.
- **Keeping the orchestrator's context small:** Use hierarchical subagents. Spawn feature leads that spawn their own specialists, so the parent only talks to two agents. Also limit work in progress to 3-5 agents.
- **Model routing:** Route planning and architecture to cheaper models, implementation to Sonnet, Opus, or Codex, and review to a dedicated model. Record this in a MODEL_ROUTING.md file.

## Notes

- Read in full: P2 (costs.md) and P3 (addyosmani.com). P1 (sub-agents.md) was read to about 40k characters, and the rest is only a summary.
- Final URLs read:
  - https://code.claude.com/docs/en/sub-agents.md
  - https://code.claude.com/docs/en/costs.md
  - https://addyosmani.com/blog/code-agent-orchestra/
- Not fetched: the agent-teams page and the hooks page, which P1 and P2 link to.
- All three fetches succeeded. No failures.
