# 08 — Code Review Process in Agent Pipelines

> How to run review rounds that catch real problems, converge, and stay affordable. Builds on guidelines 01, 02 and 05.

---

## 1. Fresh reviewer or the same session?

### Problems with a reviewer that remembers previous rounds

| Problem            | Effect                                                                                                                              |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Anchoring**      | In round 2 it mostly checks whether _its_ comments were addressed and misses new defects — especially those introduced by the fixes |
| **Persuasion**     | Between rounds the author explains its choices; models tend to agree with a convincing interlocutor and soften verdicts             |
| **Context growth** | Each round adds a diff, discussion and replies; cost rises and by round 3 the context mixes three versions of the code              |

### Problems with a fresh reviewer

| Problem                 | Effect                                                                       |
| ----------------------- | ---------------------------------------------------------------------------- |
| **Non-convergence**     | Each fresh reviewer finds something new, usually minor; review may never end |
| **Re-orientation cost** | It must understand the code again                                            |

### Recommended hybrid (as in scion-frontiers/agent-team)

- **The developer stays the same** across rounds — it benefits from remembering what it changed and why.
- **Full blind review is always done by a fresh reviewer.** It sees only code, requirements and verification results — no previous findings, arguments or author replies.
- **Fix verification** ("is finding #3 fixed?") may be done by someone who knows the history — but it is called fix verification, not a full review.
- **Anti-loop rule:** new low-priority findings from late rounds are deferred by default and do not trigger another round. Only serious issues block.
- **New full review only after a material fix** — one that changes behaviour, a contract or the risk profile. Not after cosmetic edits.

---

## 2. Full branch or only the fix diff?

Reviewing only the delta is cheaper and fine for small, local edits. But it has blind spots:

- **Breakage outside the diff:** a changed return value is visible; the ten callers relying on the old behaviour are not.
- **Patch vs. root cause:** a narrow patch can formally close a finding while the cause remains or recurs nearby.
- **Whole-change coherence:** what ships is the entire branch; a reasonable-looking fix may duplicate logic, contradict an earlier decision or leave dead code.

### Rules

| Fix type                                            | Review scope                                                                      |
| --------------------------------------------------- | --------------------------------------------------------------------------------- |
| **Material** (changes behaviour, contract, or risk) | Fresh reviewer, **entire change**. Narrowing the pass to the delta is not allowed |
| **Minor, local** (typo, rename, extra guard)        | Proportional verification of the edit **and its effects**                         |

Materiality is judged by **what the change affects**, not by its size: a one-line contract change is material.

**Compromise:** give the reviewer the full branch _and_ a marker of what changed since the last round. It knows where to look harder and still has context — but this is no longer a blind review; treat it as fix verification.

---

## 3. Making rounds cheaper: the reviewer context pack

Save what the first round learned about the code into a handover file — **facts only**.

### Allowed (neutral context)

- files and modules touched by the change, and their callers;
- contracts and invariants in that area;
- how the subsystem is structured; where similar solutions live;
- how to build and run the relevant tests;
- requirements / spec and verification evidence (test output).

### Forbidden (breaks independence)

- previous findings and their resolution;
- arguments with the author, author's explanations;
- verdicts disguised as facts ("error handling here is well designed", "this module is fine").

### Keeping it correct

- Record the **revision** the pack describes; refresh sections the fixes touched.
- Produce it with a separate cheap explorer step or partly with code (caller lists via grep/LSP), not by the reviewer itself — reviewers leak judgments into "facts".
- Findings history lives with the **task owner**, not with reviewers.

---

## 4. Other cost levers for review

- **Deterministic gate first:** build, lint, type-check and tests must pass before any LLM review.
- **Cache-friendly layout:** identical prefix every round (system prompt, tools, requirements, context pack); the new diff goes last. Run rounds without long pauses so the cache stays warm.
- **Model tiering:** cheaper model for fix verification; strong model for blind full passes.
- **Step limit** for the reviewer so it does not wander into open-ended exploration.
- **Structured output:** severity (blocking / non-blocking), location, problem, suggested fix — easy to route and to dedupe.

---

## 5. Reviewer output format

```markdown
## Findings

| #   | Severity     | Location             | Problem                                         | Suggested fix                  |
| --- | ------------ | -------------------- | ----------------------------------------------- | ------------------------------ |
| 1   | blocking     | src/parser.py:142    | Returns naive datetime; spec requires UTC-aware | Use `astimezone(timezone.utc)` |
| 2   | non-blocking | tests/test_parser.py | No test for empty string                        | Add case per spec edge case #2 |

## Spec coverage

- [x] Requirement R1
- [ ] Requirement R3 — not implemented

## Evidence

- `make test` → exit 0, 214 passed
```

---

## Checklist

- [ ] Developer persists across rounds; full review is done by a fresh, blind reviewer.
- [ ] Reviewer receives facts and evidence, never prior findings or author arguments.
- [ ] Material fix → full review of the entire change; minor fix → proportional verification.
- [ ] Late low-priority findings deferred by default; round count capped.
- [ ] Deterministic checks gate every review.
- [ ] Prefix identical across rounds; rounds run without long gaps.
- [ ] Output is structured with severities.

---

## Sources

- scion-frontiers/agent-team — `skills/software-engineering-process/SKILL.md` (review cycle, convergence, materiality rules): https://github.com/scion-frontiers/agent-team
- Anthropic — Prompt caching: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- Anthropic — Claude Code `code-review` plugin (multi-agent review with confidence scoring): https://www.claude.com/plugins
