# 04 — Orchestration and Long-Running Work

> When to use an orchestrator, how to split control between code and agents, how to run work that spans many sessions, and how to handle tasks larger than one context window. Builds on guidelines 01–03.

---

## 1. What an orchestrator is actually for

An orchestrator (coordinator / manager agent) is **not** inherently wasteful. Done right, it is a tool _against_ context bloat:

- **One agent, 300 steps:** the history accumulates all code read, all test runs, all failed attempts. Every step is expensive and the model gets confused.
- **Orchestrator + workers:** an explorer reads dozens of files but returns one page of findings; a developer starts with a clean context and a short brief; a reviewer starts clean too. The orchestrator holds only tasks, results and decisions.

It becomes wasteful when:

- the orchestrator reads code itself instead of delegating;
- workers return walls of text instead of short results;
- a five-role team is assembled for a trivial edit;
- briefs are so thin that work is redone.

### Orchestrator rules

- The orchestrator **delegates and accepts**; it does not do the work.
- Long briefs and reports live in **files**; messages carry pointers.
- Team size matches task size.
- Results are accepted by someone other than their author.

### When an orchestrator is justified

- The task does not fit one agent's context.
- It splits into independent pieces.
- Independent verification is required.
- The work runs for hours or days.

### When it is not

- A small fix that one agent completes in a dozen steps — the orchestrator is just an extra hop.

---

## 2. Process logic in code, judgment in agents

If the stage order is known (_investigate → design → implement → verify → test_), keep that **skeleton in code**. An agent-manager holding the process in its head may skip stages, loop, or over-staff — and you pay tokens for each of its decisions.

But steps like _"fix this bug"_ cannot be scripted: you do not know in advance which files to open or which hypothesis to test first. Scripting them yields either a rigid flow that breaks on non-standard tasks or so many branches that you have re-implemented a poor agent.

**Split responsibilities:**

| Owner      | Responsibility                                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------------------------- |
| **Code**   | Stage order, who checks whom, retry limits, per-stage budget, when to escalate to a human                             |
| **Agent**  | How to accomplish the work inside one stage, with a step limit and a clear done-criterion                             |
| **Checks** | Build, tests, lint — done by code wherever possible; model judgment only where unavoidable (e.g. architecture review) |

Keep an agent-manager only where the **process itself** is unclear: vague requests, research, problems that must first be understood.

### Example: code-driven pipeline over an agent runtime

```
on new_bug(issue):
    dev      = runtime.start_agent(template="developer", task=issue.spec)
    runtime.wait_until_done(dev, max_duration="45m")
    for round in 1..MAX_ROUNDS:
        if not ci.build_and_test(dev.branch):
            runtime.message(dev, ci.failures_summary()); runtime.wait_until_done(dev); continue
        reviewer = runtime.start_agent(template="code-reviewer",
                                       task=review_brief(issue.spec, dev.branch))   # fresh, blind
        verdict  = runtime.wait_for_result(reviewer)
        if verdict.blocking_findings == []: return open_pr(dev.branch)
        runtime.message(dev, verdict.blocking_findings); runtime.wait_until_done(dev)
    escalate_to_human(issue)
```

The workflow can live in Mastra, Temporal, CI or a shell script; the agents run in an isolated runtime such as Scion (guideline 09).

---

## 3. Long-running work: split one agent's work into sessions

A limit should not mean _"the task is over"_. It means _"this session is over: save progress, then decide whether another session is needed or the result already satisfies the spec."_ Splitting work into sessions keeps each context short and gives you control points.

### Proven pattern (Anthropic, long-running agent harness)

**First session — initializer:**

- creates an environment bootstrap script (e.g. `init.sh`);
- creates a progress log (e.g. `progress.md` / `claude-progress.txt`);
- expands the user's request into a detailed requirements / feature list;
- makes an initial git commit.

**Every following session — worker:**

1. Orient: read the progress log, git history and feature list; run the bootstrap and a smoke test.
2. Pick the **next single item**.
3. Implement and verify it.
4. Commit, update the progress log.
5. Leave the code in a clean, mergeable state.

**Hard-won details:**

- Keep the feature list in a **structured format** (e.g. JSON) where the agent may change **only** the "passes" flag of an item — it cannot delete or rewrite inconvenient requirements.
- Agents tend to declare the whole project done prematurely; the explicit list prevents that.

### Decision rules between sessions

- **"Done or continue" is decided externally**, not by the working agent: tests pass, all spec items marked as passing and verified by another agent or a human.
- **Cap the number of sessions** per task.
- **Progress check:** if a session closed no item, stop and escalate instead of starting another one.
- **Cut along meaning, not counters:** the agent should finish and commit one unit of work per session; the hard limit is only a safety net.

### Sizing sessions

- You cannot know in advance how many steps a whole task needs — and you do not have to. The limit defines **session size**, not task size.
- Calibrate empirically: run several typical tasks, look at how many steps one work item takes, set the limit with headroom.
- Do not cut too fine: each new session pays a re-orientation cost (reading the log, git history and relevant files).

---

## 4. Tasks larger than the context window

The model needs the **relevant** context in one request — not _all_ context. An experienced engineer does not memorize a 500-file codebase either.

| Technique                            | How                                                                                                                                               |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Targeted reading**                 | Search for definitions, callers and related tests; read line ranges, not whole files                                                              |
| **Drop and re-read**                 | Clear old file contents; re-open if needed again                                                                                                  |
| **External memory**                  | Decisions, plan, discovered quirks → files                                                                                                        |
| **Plan / design first**              | A two-page design (modules touched, interfaces, invariants) replaces holding the whole codebase in mind; each piece of work is checked against it |
| **Decomposition**                    | Each subtask touches a few files and fits the window; run in separate sessions or subagents                                                       |
| **Explorer subagents**               | "Study how auth works and return a one-page description" — 50 files read in the subagent's context, only the summary returns                      |
| **Precision via checks, not memory** | Compiler, type-checker and tests catch cross-file inconsistencies                                                                                 |
| **Mechanization**                    | Renaming across 300 files → write a script / codemod / LSP rename; the agent needs the _rule_, not every file in context                          |

**Remaining hard cases:** reasoning simultaneously over a large, tightly coupled body (a subtle bug that appears only when ten modules interact; consistency of a huge spec). Large windows help, but attention still dilutes — first narrow the suspect area, then go deep.

---

## Checklist

- [ ] Is an orchestrator justified for this task size?
- [ ] Does the orchestrator only delegate and accept?
- [ ] Are briefs and reports exchanged as files?
- [ ] Is the known stage order encoded in code, not in a prompt?
- [ ] Does each session end with a commit and an updated progress log?
- [ ] Is "done" decided by external criteria?
- [ ] Are there caps on sessions and a no-progress stop rule?
- [ ] For large tasks: design doc, decomposition, targeted reading, mechanized bulk edits?

---

## Sources

- Anthropic — Effective harnesses for long-running agents: https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
- Anthropic — Building effective agents: https://www.anthropic.com/research/building-effective-agents
- Anthropic — How we built our multi-agent research system: https://www.anthropic.com/engineering/multi-agent-research-system
- Mastra (TypeScript workflows and agents): https://mastra.ai
- scion-frontiers/agent-team — coordinator template and `software-engineering-process` skill: https://github.com/scion-frontiers/agent-team
