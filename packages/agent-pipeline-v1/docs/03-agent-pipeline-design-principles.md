# 03 — Design Principles for Agents and Agent Pipelines

> The core rules for deciding _what_ to build and _where_ each responsibility lives. Builds on guidelines 01–02.

---

## 1. Start with the simplest thing that works

- Find the simplest solution and add complexity only when it is needed. Sometimes that means **no agent at all**.
- Distinguish two kinds of systems:
  - **Workflow** — the LLM and tools are orchestrated through predefined code paths. Predictable, cheap, consistent. Use it when the steps are known in advance.
  - **Agent** — the model decides what to do next. Flexible. Use it when the path cannot be known in advance (e.g. investigating an unknown bug).
- Heavy frameworks are optional. Many patterns are a few dozen lines on top of the model API. If you use a framework, understand the code underneath.

---

## 2. Treat context as a scarce resource

- Give the agent what it needs, not everything you have.
- Write the system prompt at the right "altitude": not brittle if-then rules, not vague exhortations.
- A few diverse examples beat an exhaustive rule list.
- Persist notes and state **outside** the context window (progress files, to-do lists) and reload them when needed.

---

## 3. Design tools for agents, not for developers

- A tool is a contract between a deterministic system and a non-deterministic agent.
- Keep the tool set **minimal**. If a human cannot tell which tool to use, neither can the agent. Every extra tool is one more option to choose between.
- Namespace related tools; return **compact, relevant** output.
- Error messages must tell the agent how to fix the call (expected format + an example), not just "invalid input".

---

## 4. Use multiple agents only where they pay off

- **Good fit:** read-heavy, parallelizable work — research, exploration, independent investigations, independent review.
- **Poor fit:** several agents writing tightly coupled code together; tasks where all agents need the same shared context; many cross-dependencies.
- When one agent hands work to another, pass **full context** (decisions and their reasons), not a terse message — agents make incompatible choices when they cannot see each other's reasoning.
- Cost: see guideline 02 (≈15× chat tokens).

---

## 5. Agents are ordinary software

Principles in the spirit of _12-Factor Agents_:

- own your prompts and your control loop;
- keep state explicit and serializable;
- support pause / resume;
- treat "ask a human" as just another tool;
- think of an agent step as a stateless reducer: (state, event) → new state.

---

## 6. Verify everything

- **Independent review:** the author never accepts its own work. Another agent, tests or a human does.
- **Deterministic checks first:** build, lint, type-check, tests.
- **Evals:** realistic multi-step tasks with verifiable outcomes. Weak eval tasks hide flaws in tool design.
- **Evidence over claims:** require test output, commands run and their exit codes — not "done".
- **Observability:** traces (e.g. OpenTelemetry), token and cost metrics per agent and stage.

---

## 7. Security: avoid the "lethal trifecta"

An agent is dangerous when it simultaneously has:

1. access to private data (secrets, internal code, credentials);
2. exposure to untrusted content (web pages, emails, third-party issues, user uploads);
3. the ability to communicate externally (network, posting, sending).

Hidden instructions in untrusted content can make it exfiltrate data. Model-level defenses are not reliable, so **break one leg** — usually external communication:

- sandboxed containers;
- network allowlists;
- least-privilege credentials scoped per agent;
- human approval for outbound actions.

---

## 8. Layered control model

| Layer                          | Owns                                                                        | Typical implementation                                    |
| ------------------------------ | --------------------------------------------------------------------------- | --------------------------------------------------------- |
| **1. Process skeleton (code)** | Stage order, who verifies whom, retry counts, budgets, when to call a human | Workflow engine (Mastra, Temporal), CI, or a plain script |
| **2. Guardrails (harness)**    | Rules that must never be broken                                             | Hooks, permissions, limits, sandboxes                     |
| **3. Instructions**            | How to do the work well                                                     | Templates, specs, skills, `CLAUDE.md`                     |
| **4. Agent autonomy**          | How to solve the problem inside a stage                                     | The agent itself, bounded by limits and a done-criterion  |
| **5. Observability**           | Where time and money go                                                     | Metrics, traces, logs                                     |

### Where does a rule belong?

- Violation is **costly** or the rule is **mechanically checkable** (tests pass, budget not exceeded, forbidden files untouched) → **code / hook**.
- The rule requires **judgment** (is the architecture sound, is the requirement understood) → **agent instructions**, plus independent verification.

---

## 9. Grow the pipeline from real failures

Do **not** fine-tune everything up front. A complex pipeline is expensive to build and maintain, and rigid pipelines often hard-code workarounds for weaknesses of older models that later become obstacles.

1. Start simple: one agent (or a coordinator with one or two workers), a good spec, tests as the done-criterion.
2. Observe where it actually breaks: loops, skipped checks, overspend, wrong work.
3. Move each **recurring** failure into code:
   - skips tests → Stop hook that blocks completion on failing tests;
   - loops → limits plus a soft "wrap up" reminder;
   - mixes up stage order → move stages into a workflow;
   - overspends → budget caps and smaller sessions.
4. Revisit constraints when new models ship; remove workarounds that are no longer needed.

---

## Checklist

- [ ] Could this be a workflow instead of an agent?
- [ ] Is every tool necessary, well-named, compact in output, with actionable errors?
- [ ] Is multi-agent justified by parallelism or context size?
- [ ] Does someone other than the author verify the result?
- [ ] Are deterministic checks run before model-based review?
- [ ] Is at least one leg of the lethal trifecta broken?
- [ ] Is each rule placed in the right layer (code vs. instructions)?
- [ ] Are there metrics to see where the pipeline wastes resources?

---

## Sources

- Anthropic — Building effective agents: https://www.anthropic.com/research/building-effective-agents
- Anthropic — Effective context engineering for AI agents: https://www.anthropic.com/research/effective-context-engineering-for-ai-agents
- Anthropic — Writing effective tools for agents (Engineering blog, Sep 2025)
- Anthropic — How we built our multi-agent research system: https://www.anthropic.com/engineering/multi-agent-research-system
- Cognition — Don't build multi-agents: https://cognition.ai/blog/dont-build-multi-agents
- HumanLayer — 12-Factor Agents: https://github.com/humanlayer/12-factor-agents
- Simon Willison — The lethal trifecta for AI agents: https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/
