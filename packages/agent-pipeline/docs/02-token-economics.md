# 02 — Token Economics of Agent and Multi-Agent Systems

> Why agents — and especially multi-agent systems — burn so many tokens, and which levers actually reduce the bill. Builds on guideline 01.

---

## 1. Orders of magnitude

Anthropic's data from its multi-agent research system:

- a single agent uses roughly **4×** the tokens of a chat interaction;
- a multi-agent system uses roughly **15×**.

Multi-agent systems are therefore economically justified only when the task value is high enough to pay for the extra performance: heavy parallelization, information that exceeds one context window, many independent tools or sources.

---

## 2. Where the multiplication comes from

| #   | Cause                                    | Mechanism                                                                                                                                                                                         |
| --- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Re-reading the history on every step** | The model is stateless; every step re-sends the whole history. Input cost grows roughly quadratically with the step count. Multiple agents multiply this by the number of agents.                 |
| 2   | **Per-agent bootstrap**                  | Each new agent pays for its system prompt, tool definitions, project rules and brief — often thousands to tens of thousands of tokens — before doing any work.                                    |
| 3   | **Duplicated exploration**               | Agents share no memory. Three agents that need the same module each open and read the same files. The reviewer re-reads what the developer read; the coordinator reads both reports.              |
| 4   | **Hand-off overhead**                    | Coordinator writes a brief → worker reads it → worker writes a report → coordinator reads it. Plus status messages and polling. Too-short briefs cause wrong work; too-long ones are just tokens. |
| 5   | **Rework loops**                         | Agents misunderstand each other's decisions; output does not fit; "build → review → fix → review" may run several rounds, each repeating causes 1–4.                                              |
| 6   | **Parallel breadth**                     | With many workers, the system explores more options and verifies more hypotheses. Part of the quality gain _is_ the extra spend — but so is the bill.                                             |

---

## 3. Levers that reduce cost

### 3.1 Cache-friendly prompt layout

- Identical prefix across steps and across runs: tools → system prompt → shared documents → variable tail.
- No volatile values in the prefix. Fixed tool set per session.
- Avoid idle gaps longer than the cache TTL in hot loops.

### 3.2 Keep each context short

- Subagents return **short conclusions**, not everything they read.
- Large briefs, reports and artifacts go into **files**; messages carry only a path/link.
- Clear old tool results and compact in large chunks (guideline 01 §7).
- Prefer targeted reads (search, line ranges) over whole-file reads.

### 3.3 Avoid duplicated exploration

- Produce a **context pack / handover file** once: affected files, callers, contracts, how to build and test. Later agents start from it instead of rediscovering the codebase.
- Keep it factual — no verdicts (see guideline 08 for why this matters in review).
- Record which revision it describes; refresh the sections the change touched.

### 3.4 Put cheap deterministic checks first

- Build, lint, type-check and tests run **before** any LLM reviewer. There is no point paying a model to review code that does not compile.
- Use code, not models, for anything mechanically checkable (file lists, caller graphs via grep/LSP, schema validation).

### 3.5 Model tiering

- Strong models for planning, design and blind review.
- Cheaper models for fix verification, summarization, formatting, routine exploration.

### 3.6 Size the team to the task

- Small fix: one developer + one reviewer. No investigator, no architect.
- Spawn extra roles only when the task genuinely needs them.
- Do not put an orchestrator between the user and a ten-step task.

### 3.7 Bound the loops

- Step / model-call / duration limits per session (guideline 06).
- Cap the number of review rounds; default-decline late low-priority findings (guideline 08).
- Cap the number of continuation sessions and stop when a session makes no measurable progress (guideline 04).

### 3.8 Measure

- Track tokens per agent, per stage and per task, split into regular input, cache reads, cache writes and output.
- Find the stage that burns the most and fix that first.

---

## 4. Anti-patterns

- Orchestrator that reads code itself instead of delegating.
- Workers that paste full file contents or full logs into their reports.
- Five-role team for a one-line fix.
- Re-reviewing the entire branch with a fresh strong model after every cosmetic edit.
- Long pauses between steps of a large-context agent (cache expiry).
- Changing the system prompt or tools between steps "just slightly".
- Unlimited retries on failing tool calls.

---

## Checklist

- [ ] Shared prefix identical across steps and runs.
- [ ] Subagent outputs capped in size; big content goes to files.
- [ ] Context pack exists for multi-step work on the same code area.
- [ ] Deterministic checks gate every LLM review.
- [ ] Model choice matched to the task type.
- [ ] Team size matched to task size.
- [ ] Step, round and session caps in place.
- [ ] Token metrics collected per agent and per stage.

---

## Sources

- Anthropic — How we built our multi-agent research system: https://www.anthropic.com/engineering/multi-agent-research-system
- Anthropic — Prompt caching: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- Anthropic — Effective context engineering for AI agents: https://www.anthropic.com/research/effective-context-engineering-for-ai-agents
