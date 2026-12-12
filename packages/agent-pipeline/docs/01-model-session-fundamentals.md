# 01 — How an LLM Agent Session Works: Context, Cache, Compaction

> Foundation guideline. Read this first: almost every other rule about cost, limits, orchestration and review follows from the mechanics described here.

---

## 1. There is no "session" on the model side

- The model is **stateless**. It remembers nothing between API requests.
- What we call a "session" is a **message history kept by the harness** (Claude Code, Codex, Gemini CLI, your own code).
- On every step the harness **re-sends the entire history**, receives a response, appends it to the history, and repeats.
- The **request** carries the full history. The **response** carries only the new content the model just produced.

**Analogy:** a colleague with total amnesia. Every morning you forward them the whole email thread since day one, plus one new line at the bottom.

---

## 2. Anatomy of a single request

The request is assembled in a fixed order:

| #   | Part                 | What it contains                                                                                                     | Typical behaviour                             |
| --- | -------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| 1   | **Tool definitions** | Name, description and parameter schema of every tool the agent can call                                              | Stable for the whole session                  |
| 2   | **System prompt**    | Role, rules, project instructions (e.g. `CLAUDE.md`), environment info, skill list                                   | Stable for the whole session                  |
| 3   | **Messages**         | User messages, assistant replies, assistant tool calls, tool results (file contents, command output, search results) | Grows on every step; usually the largest part |

The **response** contains:

- reasoning / thinking (if enabled);
- text;
- tool-call requests;
- a **stop reason**: finished, wants to call a tool, or hit the output-length limit.

---

## 3. The agent loop

One user message such as _"Fix the failing test"_ is not answered in one call. The harness runs a loop:

1. Model reads the task → decides to run the tests (model call #1).
2. Harness runs the tests → appends the output → model reads it and decides to open a file (call #2).
3. Harness returns the file → model decides on a fix (call #3).
4. Harness applies the edit → model decides to re-run tests (call #4).
5. Tests pass → model writes the final answer (call #5).

Each _"model thinks → harness acts → model sees the result"_ iteration is a **step**. One message here took 5 steps; a hard task can take hundreds.

---

## 4. The context window

- The **context window** is everything the model can "see" at once: the whole request plus its own response.
- As of Dec 2026, current Claude models have a 1M-token window; other Claude models have 200k. Other vendors differ — check your model.
- **Bigger is not better.** As the token count grows, accuracy and recall degrade ("context rot"). Treat context as a finite attention budget with diminishing returns.
- The model does **not** read the history top-to-bottom like a human. It processes the whole prompt in parallel; every token can relate to every other token, and every generated token can draw on anything in the context.
- Consequences:
  - every answer is shaped by **everything** currently in context — including stale or wrong material from early in the session;
  - irrelevant content dilutes attention, so important details get missed;
  - sometimes a fresh session with a short handover note outperforms continuing a long one.
- Claude's API strips **thinking blocks from previous turns** automatically; the model does not see its old reasoning on later turns.

---

## 5. Worked example: how the context grows

Task: _"Fix failing test `test_parse_date`"_. Numbers are illustrative and rounded.

| Step | Added to history                          | Total request | Read from cache | New (written to cache) | Model action                     |
| ---- | ----------------------------------------- | ------------- | --------------- | ---------------------- | -------------------------------- |
| 1    | Tools 8,000 + system 4,000 + user msg 100 | 12,100        | 0               | 12,100                 | Calls `run_tests`                |
| 2    | Tool call 300 + test output 1,500         | 13,900        | 12,100          | 1,800                  | Calls `read_file parser.py`      |
| 3    | Call 100 + file 6,000                     | 20,000        | 13,900          | 6,100                  | Calls `read_file test_parser.py` |
| 4    | Test file + call 3,200                    | 23,200        | 20,000          | 3,200                  | Calls `edit_file`                |
| 5    | Edit call + result 500                    | 23,700        | 23,200          | 500                    | Calls `run_tests`                |
| 6    | Test output 900                           | 24,600        | 23,700          | 900                    | Writes final answer              |

**Takeaways**

- The conversation itself is ~24.6k tokens, but the model **processed ~117.5k input tokens** because each step re-reads everything. Total input grows roughly quadratically with the number of steps.
- **Tool results dominate** the context, not the model's reasoning. The 6k-token file read in step 3 is re-read on every later step.
- With caching (see §6) the bill is ~40k "input-equivalent" tokens instead of 117.5k: writes 24.6k × 1.25 ≈ 30.8k, reads 92.9k × 0.1 ≈ 9.3k. Output tokens are billed separately at full price.

What happens next:

- **Next message within a few minutes:** almost the whole history is read from cache; only the tail is new.
- **Next message after 20 minutes:** the cache has expired; ~25k tokens must be written to cache again at 1.25× — one step costs about as much as the whole previous run.
- **Context reaches ~150k:** the harness clears old tool results (replaced with a placeholder). Context shrinks, but the prefix changed, so the cache is rebuilt.
- **Context approaches the limit:** compaction replaces the older history with a short summary; work continues from the summary.

---

## 6. Prompt caching

### What it is

Processing each input token is expensive. The provider stores the computed state for the **beginning (prefix)** of a request. If the next request starts with exactly the same prefix, that part is reused and only the new tail is processed.

### Rules (Anthropic API, Dec 2026)

- **Prefix only, exact match only.** The cache covers tools → system → messages, in that order, up to a cache breakpoint. A change of even one token invalidates **everything after it**.
- **Price multipliers** (relative to base input price):
  - 5-minute cache write: **1.25×**
  - 1-hour cache write: **2×**
  - cache read: **0.1×**
- **TTL:** 5 minutes by default; the timer is refreshed on every cache read, so an active session keeps its cache warm. A 1-hour TTL is available at a higher write price.
- **Output is never cached.** Caching only reduces the cost of reading the request.
- In an agent loop, each step reads everything up to the previous step from cache and writes only the newest assistant turn + tool result.

### Practical rules

- Put everything **stable at the start**, everything **changing at the end**.
- Never inject timestamps, random IDs or per-request values into the system prompt or tool definitions.
- Do not change the tool set mid-session — tools are the very first part of the prefix.
- Long idle pauses cost money: the cache must be re-written afterwards.
- For repeated runs (e.g. review rounds), keep the shared prefix byte-identical across runs and append the variable part last.

---

## 7. When the context fills up

| Technique                                  | What it does                                                                                                                        | Trade-off                                          |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| **Context editing — tool-result clearing** | The API automatically removes the oldest tool results and replaces each with a placeholder so the model knows something was removed | Breaks the cache from the edit point onward        |
| **Context editing — thinking clearing**    | Removes old thinking blocks                                                                                                         | Same                                               |
| **Compaction**                             | Older turns are replaced by a model-written summary (server-side on the Claude API; automatic in Claude Code near the limit)        | Details not in the summary are lost; cache rebuilt |
| **External memory**                        | Progress files, notes, handover docs written to disk and re-read when needed                                                        | Requires discipline in prompts/hooks               |
| **Subagents**                              | Heavy reading happens in a separate context; only a summary returns                                                                 | Extra bootstrap cost per subagent                  |
| **Fresh session**                          | `/clear` in Claude Code, `reincarnate` in Scion, with a handover note                                                               | Re-orientation cost at session start               |

**Rule:** clear in **large chunks**, not a little on every step — each clearing invalidates the cache. Anthropic exposes a "clear at least N tokens" setting precisely so that a clearing is skipped when it would not be worth breaking the cache.

---

## 8. Does the model know its budget?

- Usually **no** — limits are enforced by the harness (see guideline 06).
- Exception: **context awareness** in some Claude models. The API tells the model its total context budget in the system prompt and sends usage updates after each tool call, so it can plan long work instead of guessing. This concerns the context window, not your step or money limits.

---

## Checklist

- [ ] Stable content (tools, system prompt, shared docs) at the start of the request; variable content at the end.
- [ ] No timestamps or random values in the cached prefix.
- [ ] Tool set fixed for the whole session.
- [ ] Large tool outputs trimmed or summarized before they enter the history.
- [ ] Context clearing / compaction configured, in large chunks.
- [ ] Important state written to files, not kept only in the conversation.
- [ ] Long pauses avoided in hot loops, or 1-hour TTL used deliberately.

---

## Sources

- Anthropic — Prompt caching: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- Anthropic — Context windows (sizes, context rot, context awareness): https://platform.claude.com/docs/en/build-with-claude/context-windows
- Anthropic — Context editing: https://platform.claude.com/docs/en/build-with-claude/context-editing
- Anthropic — Compaction: https://platform.claude.com/docs/en/build-with-claude/compaction
- Anthropic — Effective context engineering for AI agents: https://www.anthropic.com/research/effective-context-engineering-for-ai-agents
