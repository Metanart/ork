# 07 — Hooks: Deterministic Control Points in the Agent Loop

> What hooks are, how they work mechanically, which events exist, and how to use them for safety, quality and budget control. Builds on guidelines 03 and 06.

---

## 1. What a hook is

A hook is **your program that the agent harness runs automatically at a specific point in its loop**. The model does not call it and cannot skip it.

- An instruction in a prompt can be forgotten or ignored.
- A hook always fires, because ordinary code invokes it.

Analogy: a turnstile. Everyone passing a certain point goes through it, whether they want to or not.

---

## 2. How hooks work (Claude Code; other harnesses are similar)

1. **Configure** in a settings file: _on event X, for tools matching Y, run command Z_.
2. **Event fires** → the harness runs the command and passes a **JSON description** of the situation on stdin (event name, tool name, tool parameters, session id, etc.).
3. The harness **waits** for the hook to finish (hooks are synchronous).
4. The harness reads the **result**:

| Exit code | Meaning                                                                                |
| --------- | -------------------------------------------------------------------------------------- |
| `0`       | OK, continue. Optional JSON on stdout can carry a structured decision or extra context |
| `2`       | **Block.** stderr is fed back to the model as the reason, so it can correct itself     |
| other     | Non-blocking error: shown to the user, execution continues                             |

A hook can also **add context** for the model (e.g. inject a reminder or fresh project info).

### Minimal configuration example

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Read|Edit|Write",
        "hooks": [
          { "type": "command", "command": "$CLAUDE_PROJECT_DIR/.claude/hooks/protect-secrets.sh" }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "$CLAUDE_PROJECT_DIR/.claude/hooks/require-green-tests.sh"
          }
        ]
      }
    ]
  }
}
```

### `protect-secrets.sh` (PreToolUse)

```bash
#!/usr/bin/env bash
input=$(cat)
path=$(echo "$input" | jq -r '.tool_input.file_path // empty')
if [[ "$path" == *".env"* || "$path" == *"secrets/"* ]]; then
  echo "Blocked: access to $path is not allowed. Use the config loader instead." >&2
  exit 2
fi
exit 0
```

### `require-green-tests.sh` (Stop)

```bash
#!/usr/bin/env bash
if ! make test >/tmp/test.log 2>&1; then
  echo '{"decision": "block", "reason": "Tests are failing. See /tmp/test.log and fix them before finishing."}'
  exit 0
fi
exit 0
```

---

## 3. Event catalog

Claude Code groups events by cadence: **once per session** (SessionStart, SessionEnd), **once per turn** (UserPromptSubmit, Stop, StopFailure), and **on every tool call** inside the loop (PreToolUse, PostToolUse).

| When                             | Claude Code        | Gemini CLI     | Typical use                                                                    |
| -------------------------------- | ------------------ | -------------- | ------------------------------------------------------------------------------ |
| Session starts                   | `SessionStart`     | `SessionStart` | Load progress log, recent commits, ticket text                                 |
| Session ends                     | `SessionEnd`       | `SessionEnd`   | Save summary / progress, emit metrics                                          |
| User message arrives             | `UserPromptSubmit` | `BeforeAgent`  | Add context, validate or reject the request                                    |
| Before a tool runs               | `PreToolUse`       | `BeforeTool`   | Gatekeeper: block dangerous commands, protect secrets, enforce package manager |
| After a tool runs                | `PostToolUse`      | `AfterTool`    | Format changed files, run linter, feed errors back                             |
| Before a model request           | —                  | `BeforeModel`  | Modify prompt, swap model, mock response                                       |
| After a model response           | —                  | `AfterModel`   | Inspect / post-process the response                                            |
| Agent wants to finish            | `Stop`             | `AfterAgent`   | Definition-of-done gate: refuse to stop if tests fail                          |
| Subagent finished                | `SubagentStop`     | —              | Validate subagent output                                                       |
| Before history compaction        | `PreCompact`       | —              | Save state; can defer compaction                                               |
| Waiting for user / notifications | `Notification`     | `Notification` | Alerts                                                                         |

Event sets evolve quickly — check the current reference for your harness version.

---

## 4. Blocking semantics differ by event

| Event type                           | What "block" means                                                                                              |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| **Before** (PreToolUse / BeforeTool) | The action is prevented; the model gets the reason and continues                                                |
| **After** (PostToolUse / AfterTool)  | Nothing to prevent — the action already happened. The hook can only report the problem so the next step differs |
| **Stop**                             | Prevents _stopping_: the agent is sent back to work with the reason                                             |
| **Agent/model events in Gemini CLI** | Exit 2 aborts the turn; for tool events it blocks the tool but the agent continues                              |

---

## 5. Recipes

| Goal                                                 | Hook                                                                                                                  |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Never read or write secrets                          | PreToolUse on file tools → exit 2 on protected paths                                                                  |
| Enforce project tooling (e.g. `uv` instead of `pip`) | PreToolUse on Bash → exit 2 with the correct command                                                                  |
| Auto-format / lint after edits                       | PostToolUse on Edit/Write → run formatter; surface lint errors to the model                                           |
| Done means green tests                               | Stop → run tests; block stopping on failure                                                                           |
| Session continuity                                   | SessionStart → inject progress log; SessionEnd → append summary                                                       |
| Soft step limit                                      | PostToolUse → increment counter; near the limit inject "N steps left — commit and write progress"                     |
| Hard limit counting                                  | Hooks on model-call / turn-end events increment counters and stop the agent (this is how Scion implements its limits) |
| Audit trail                                          | PostToolUse → append tool name, args, result size to a log                                                            |

---

## 6. Infrastructure-level hooks (example: Scion)

Outside the agent, around the container:

- **Pre-start hooks** — a script inside the container before the agent starts (prepare environment, install packages). If it fails, the agent does not start.
- **Lifecycle hooks** — on the Hub, when an agent changes phase (started, stopped, failed); they call an external HTTP endpoint, e.g. to notify your pipeline. Configured by an administrator.

---

## 7. Cautions

- Hooks run **with your privileges**. Hooks from someone else's repository are someone else's code on your machine — review them (Gemini CLI fingerprints project hooks for this reason).
- Hooks are **synchronous**: a slow hook on every tool call slows the whole agent. Set timeouts.
- Write block reasons to **stderr**; keep stdout for structured JSON.
- Test hooks standalone by piping sample JSON into them before enabling.
- Keep hooks small and deterministic; put heavy logic in a separate service.

---

## Checklist

- [ ] Every must-never-happen rule is a Pre-hook, not a prompt instruction.
- [ ] Done-criteria enforced by a Stop hook.
- [ ] Post-hooks give the model actionable feedback.
- [ ] Session start/end hooks maintain continuity files.
- [ ] Hooks have timeouts and are fast.
- [ ] Third-party hooks reviewed before enabling.

---

## Sources

- Claude Code — Hooks reference: https://code.claude.com/docs/en/hooks
- Claude Code — Hooks guide: https://code.claude.com/docs/en/hooks-guide
- Gemini CLI — Hooks: https://geminicli.com/docs/hooks/
- Gemini CLI — Hooks reference: https://geminicli.com/docs/hooks/reference/
