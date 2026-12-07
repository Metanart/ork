# 05 — Writing Specs and Instructions for Agents

> How to write task specifications that agents build from correctly, and how to write role prompts that actually help. Builds on guideline 03.

---

## 1. Why the spec matters

Coding agents are strong at executing instructions and weak at reconstructing missing intent. They solve the prompt they received, not the problem you meant. Whatever you leave ambiguous, they fill with plausible guesses. A spec moves engineering thinking earlier, where mistakes are cheapest.

There is no single formal standard, but practice has converged. The main references are listed at the end.

---

## 2. What a spec must contain

| #   | Section                  | Content                                                                               | Why                                              |
| --- | ------------------------ | ------------------------------------------------------------------------------------- | ------------------------------------------------ |
| 1   | **Why**                  | The problem, who has it, the goal                                                     | Without it the agent solves the literal wording  |
| 2   | **What changes**         | Required behaviour, written to be testable                                            | Defines success                                  |
| 3   | **What must NOT change** | Public APIs, data formats, neighbouring modules, behaviour that must be preserved     | Agents eagerly "improve" things nobody asked for |
| 4   | **Constraints**          | Allowed / forbidden technologies, patterns, dependencies; existing solutions to reuse | Keeps the solution in the project's style        |
| 5   | **Edge cases**           | Empty input, errors, large volumes, concurrency, permissions                          | Otherwise filled with guesses                    |
| 6   | **Done criteria**        | Which tests pass, which commands succeed, what evidence to show                       | Makes "done" checkable                           |
| 7   | **Context map**          | Affected files/modules, where to find examples, related docs                          | Saves many exploration steps                     |

### Writing requirements: EARS notation

EARS (Easy Approach to Requirements Syntax), used by Kiro:

```
WHEN <condition / event>
THE SYSTEM SHALL <expected behaviour>
```

Example:

```
WHEN a user submits a date string in ISO-8601 format with a timezone offset
THE SYSTEM SHALL return a timezone-aware datetime in UTC.

WHEN the date string is empty
THE SYSTEM SHALL raise ValidationError("date is required").
```

EARS requirements are unambiguous, testable and map directly to test cases.

---

## 3. Process rules

1. **Short but precise.** A 50-page spec eats context and dilutes attention. Split large work into several short specs.
2. **"What" before "how".** Requirements and design are separate phases; approve requirements before design.
3. **Let the agent interview you.** If the idea is not fully thought through, ask the agent to question you until it can write the spec, then save it (e.g. `SPEC.md`). Spec Kit has a dedicated `clarify` phase for this.
4. **Build in a fresh session.** Write the spec in one session; implement in another, with a clean context and only the spec as input.
5. **Keep the spec alive.** If decisions change during implementation, update the spec, not only the code — or the next agent works from an outdated document.
6. **Review against the spec.** The review question is "does this satisfy the spec?", not "do I like this code?".
7. **Require evidence.** Ask the agent to show test output, commands run and results instead of claiming success.

### Established workflows

| Tool                           | Flow                                                                              | Artifacts                                                                       |
| ------------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **GitHub Spec Kit**            | constitution → specify → clarify → checklist → plan → tasks → analyze → implement | `constitution.md` (project-wide rules), `spec.md`, `plan.md`, `tasks.md`        |
| **Kiro**                       | requirements → design → tasks (or design-first)                                   | `requirements.md` (user stories + EARS) or `bugfix.md`, `design.md`, `tasks.md` |
| **Claude Code best practices** | explore → plan → code → commit; interview → `SPEC.md` → build in fresh session    | `SPEC.md`, plan mode                                                            |

---

## 4. Templates

### 4.1 Feature spec

```markdown
# Feature: <name>

## Why

<problem, who is affected, desired outcome>

## Requirements

- WHEN <event> THE SYSTEM SHALL <behaviour>
- ...

## Must not change

- <public API / format / behaviour that must be preserved>

## Constraints

- Use: <libraries, patterns, existing modules>
- Do not use: <...>

## Edge cases

- <case> → <expected behaviour>

## Context map

- Affected: <paths>
- Examples to follow: <paths>
- Related docs: <links>

## Done when

- [ ] <test suite / specific tests> pass
- [ ] <command> succeeds
- [ ] Evidence attached: test output, commands and exit codes
```

### 4.2 Bugfix spec

```markdown
# Bug: <title>

## Current behaviour

<what happens, with reproduction steps / failing test>

## Expected behaviour

<what should happen>

## Unchanged behaviour

<related behaviour that must stay exactly as is — regression guard>

## Suspected area

<files / modules, if known>

## Done when

- [ ] A test reproducing the bug fails before the fix and passes after
- [ ] Full test suite passes
- [ ] Root cause explained in one paragraph (not just the symptom patched)
```

---

## 5. Role prompts: what they do and don't do

### Personas do not make the model smarter

A Wharton study (Dec 2025) tested six models on graduate-level science, engineering and law questions:

- "Expert" personas gave **no consistent accuracy gain**; sometimes results got worse.
- Matching the persona to the domain (a "physics expert" on physics) made little difference.
- **Low-knowledge personas** ("layperson", "child") generally **reduced** accuracy.
- Authors' recommendation: invest in task-specific instructions rather than persona assignment.

### What a role is good for

A role **focuses attention and tone**. "Security reviewer" makes the model look for vulnerabilities rather than style issues; "architect" makes it start from structure rather than code. That is steering of priorities, not added intelligence.

### Write a job description, not a persona

Keep a one-line role as a header; put the value in what follows:

```markdown
You are the code reviewer for this change.

## You are responsible for

- correctness against SPEC.md
- regressions in the "must not change" list
- missing tests for new behaviour

## You are NOT responsible for

- style issues covered by the linter
- redesigning the architecture

## How to work

1. Read SPEC.md and the diff.
2. Run the test suite.
3. Check each requirement against the code.

## Output

A list of findings, each with: severity (blocking / non-blocking), file:line, problem, suggested fix.

## Stop and escalate when

- the spec is contradictory or missing a decision you need.
```

Drop "world-class", "senior expert with 20 years" and similar adjectives — they are noise.

---

## Checklist

- [ ] Spec states why, what changes, what must not change.
- [ ] Requirements are testable (EARS or equivalent).
- [ ] Edge cases and done criteria are explicit.
- [ ] Context map points to the relevant files.
- [ ] Spec is short enough to leave room for work.
- [ ] Implementation runs in a fresh session from the spec.
- [ ] Spec updated when decisions change.
- [ ] Role prompts describe responsibilities, procedure, output and escalation — not personas.

---

## Sources

- Addy Osmani — How to write a good spec for AI agents: https://addyosmani.com/blog/good-spec/
- Anthropic — Best practices for Claude Code: https://code.claude.com/docs/en/best-practices
- GitHub Spec Kit: https://github.github.com/spec-kit/
- Kiro — Specs: https://kiro.dev/docs/specs/
- Wharton GAIL — Playing Pretend: Expert Personas Don't Improve Factual Accuracy: https://gail.wharton.upenn.edu/research-and-insights/playing-pretend-expert-personas/
- Anthropic — Prompting best practices (system prompts, roles): https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/system-prompts
