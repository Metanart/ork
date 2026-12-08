# 06 — Execution Limits for Agents

> What each kind of limit counts, what it is scoped to, how it interacts with the model, and how to combine limits into a safe, cost-controlled setup. Builds on guidelines 01 and 04.

---

## 1. First: what is a "step"?

One user message ("Fix the failing test") is processed as a loop:

1. Model reads the task, decides to look at the test → **model call 1**.
2. Harness opens the file, model reads it, decides to run tests → **call 2**.
3. Model sees the error, decides to edit a line → **call 3**.
4. Model decides to re-run tests → **call 4**.
5. Tests pass, model writes the answer → **call 5**.

Each _"model thinks → harness acts → model sees the result"_ cycle is a **step**. Here: 5 steps for one message. A hard task can take 100+.

**Warning:** "step", "turn" and "iteration" mean different things in different frameworks. The same number can represent very different amounts of work.

---

## 2. Taxonomy of limits

### 2.1 Per model call

| Limit                                | Counts                         | Protects against                                                                      |
| ------------------------------------ | ------------------------------ | ------------------------------------------------------------------------------------- |
| **Max output tokens** (`max_tokens`) | Length of one response         | A single runaway answer. Output is cut mid-sentence; the API reports the stop reason. |
| **Thinking budget / effort level**   | Reasoning depth per call       | Cost per call (higher = more expensive and usually better on hard tasks)              |
| **Request timeout**                  | Wait time for one API response | Hung requests                                                                         |

### 2.2 Agent loop

| Limit                         | Examples                                                                                                                                                                                                                                                                           | Counts                                                                                    |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| **Steps / turns of the loop** | OpenAI Agents SDK `max_turns` (raises `MaxTurnsExceeded`, `None` disables); Claude Agent SDK `maxTurns` / `max_turns`; LangGraph `recursion_limit` (each node run is a step, default 25, raises `GraphRecursionError`); CrewAI `max_iter` (default 20; then forces a final answer) | Loop iterations — protects against agents going in circles                                |
| **Model calls**               | Scion `max_model_calls`                                                                                                                                                                                                                                                            | Every individual LLM request — closest proxy for cost                                     |
| **Turns (full reply cycles)** | Scion `max_turns`                                                                                                                                                                                                                                                                  | Complete "receive input → work → reply" cycles, each possibly containing many model calls |

### 2.3 Money and tokens

| Limit                         | Examples                                                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Dollar budget per session** | Claude Agent SDK `maxBudgetUsd` / `max_budget_usd` (session ends with result subtype `error_max_budget_usd`) |
| **Token budget**              | AutoGen `TokenUsageTermination` (total / prompt / completion thresholds)                                     |

### 2.4 Time

| Limit                   | Examples                                                                        |
| ----------------------- | ------------------------------------------------------------------------------- |
| **Wall-clock duration** | Scion `max_duration`; CrewAI `max_execution_time`; AutoGen `TimeoutTermination` |

### 2.5 Retries and rate

| Limit           | Examples                             | Note                                       |
| --------------- | ------------------------------------ | ------------------------------------------ |
| **Retry limit** | CrewAI `max_retry_limit` (default 2) | Retries silently multiply cost on failures |
| **Rate limit**  | CrewAI `max_rpm`; gateway RPM/TPM    | Avoid provider throttling                  |

### 2.6 Semantic stop conditions

Not counters but "stop when…": AutoGen `TextMentionTermination`, `HandoffTermination`, `ExternalTermination`; or "stop when tests pass".

### 2.7 Gateway / account level (cannot be bypassed by the agent)

- Proxies such as LiteLLM: `max_budget` + `budget_duration` per key, team, user or model; RPM/TPM; max parallel requests. Requests are rejected once the budget is exceeded; spend resets at the end of the period.
- Provider-level organization spend limits.

### 2.8 Infrastructure

CPU, memory, disk and process limits of the container; sandbox lifetime. These protect the machine, not the model budget.

---

## 3. Scope: per message or per session?

Always check in the docs **what** the counter counts and **over what period**.

| System                             | Step/turn limit scope                                     | Budget scope                                                          |
| ---------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------- |
| OpenAI Agents SDK                  | One `Runner.run` (one input)                              | —                                                                     |
| Claude Agent SDK (streaming input) | Restarts for each queued message                          | Accumulates across messages in the same conversation; `/clear` resets |
| Scion                              | Whole agent run; counters reset when the agent is resumed | — (duration also whole run)                                           |

Claude Agent SDK detail: `maxTurns: 0` means _no limit_; `maxBudgetUsd: 0` is rejected as invalid.

---

## 4. Does the model know about the limits?

**Usually not.** Limits are counters in the harness. Before the next loop iteration, the harness checks the counter; if exhausted, it simply does not send the next request. Nothing changes inside the model — like a circuit breaker: the appliance knows nothing about it, the power just goes off.

Downside: the agent can be stopped **mid-work** (e.g. right after an edit, before re-running tests), leaving a half-finished result.

**Exceptions:**

- **Context awareness** (some Claude models): the model is told its context budget and gets usage updates after tool calls. This is about the context window, not your step/money limits.
- **Graceful finish** (CrewAI): when `max_iter` is reached, the executor asks the model for a final answer ("Maximum iterations reached. Requesting final answer.") — the model learns of the limit only at the end.

**Why hard limits are hidden by design:** a hard limit is a safety net for when things go wrong. It must work even if the model is confused, looping or ignoring instructions. Models also count their own steps poorly, and knowing about a tight budget can make them rush, cut corners or give up early.

---

## 5. Two-layer pattern: soft + hard

| Layer    | Visible to model? | Implementation                                                                                                                                                                     | Purpose                                 |
| -------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| **Soft** | Yes               | In the brief: "You have about 30 steps. If you can't finish, save progress to `progress.md` and list what remains." Plus a hook that injects "5 steps left — wrap up" near the end | Lets the agent plan and finish cleanly  |
| **Hard** | No                | Real limit set with headroom (e.g. 40)                                                                                                                                             | Safety net if the soft layer is ignored |

---

## 6. What happens when a limit fires

- Frameworks differ: some **raise an exception**, others return a **result flagged** with the reason.
- Design for it:
  - catch the exception / check the flag;
  - persist state (progress file, commit, checkpoint);
  - return the partial result;
  - decide externally whether to continue in a new session (guideline 04).

---

## 7. Choosing values

- You cannot know the total steps a task needs — treat the limit as **session size**, not task size.
- Measure: run typical tasks, read the metrics, see how many steps one unit of work takes; set the hard limit with headroom.
- Re-calibrate when models, tools or task types change.

---

## 8. Recommended baseline

1. **Step / model-call limit** in the agent loop — against loops.
2. **Money cap at the gateway** — a hard boundary the agent cannot bypass, even if internal counters fail.
3. **Duration limit** at the infrastructure level — against hangs.
4. **Soft layer** in the prompt + reminder hook — for clean wrap-ups.
5. **Partial-result handling** — never lose finished work.

---

## Checklist

- [ ] I know what "step"/"turn" means in my framework.
- [ ] I know whether each limit is per message or per session.
- [ ] Hard limits are set with headroom above soft limits.
- [ ] A gateway-level money cap exists.
- [ ] Limit exhaustion saves state and returns partial results.
- [ ] Retry limits are bounded.
- [ ] Values are calibrated from metrics, not guessed.

---

## Sources

- OpenAI Agents SDK — Running agents: https://openai.github.io/openai-agents-python/running_agents/
- Claude Agent SDK — Configuration (`maxTurns`, `maxBudgetUsd`): https://code.claude.com/docs/en/agent-sdk/configuration
- LangGraph — Recursion limit: https://langchain-ai.github.io/langgraph/how-tos/recursion-limit
- CrewAI — Agents (`max_iter`, `max_rpm`, `max_execution_time`, `max_retry_limit`): https://docs.crewai.com/concepts/agents
- AutoGen — Termination conditions: https://microsoft.github.io/autogen/dev/reference/python/autogen_agentchat.conditions.html
- LiteLLM — Budgets and rate limits: https://docs.litellm.ai/docs/proxy/users
- Anthropic — Context windows (context awareness): https://platform.claude.com/docs/en/build-with-claude/context-windows
