# 0032. The stop warning is composed from parts of the rule and sent twice

- Status: accepted
- Date: 2026-12-08

## Context

A preset gives one `stopWarningText` for all its limit rules, sent once when the first threshold is reached. The agent learns neither which limit is near nor how much is left. The text tells the developer to "finish the action" for the time limit too, where it may be cut off in the middle of one. A table of texts keyed by role would multiply with roles and specializations that do not change what an agent has to do.

## Options considered

- **Each rule gives its whole text.** The part about what to leave would be repeated in every rule.
- **Default texts keyed by handler and role.** Rejected: the role changes the text only through the documents it writes, and texts would repeat across roles.
- **Percentages of the limit used, alone.** Ten percent means different numbers of steps for different limits, and "90% used" reads like progress of the task.

## Decision

- **The warning has four parts:**
  1. **the situation**, computed by the runtime: about how many steps are left, the least over all limits, with the nearest limit and the share of it used. Steps left by tokens is the tokens left divided by the size of the last step; by time, the time left divided by the average step;
  2. **how the agent will be stopped**, a fragment by the effect of the rule;
  3. **what happens after the stop**, fragments by the mode and the `afterStop` handlers, which also ask for the documents they require, see [0030](0030-stop-handlers-require-documents.md);
  4. **what to leave**, the `unfinishedGuidance` of each unfinished document of the agent.
- **The fragments live in code,** one for each effect, mode and handler. A new text is needed only for a new effect, mode, handler or kind, never for a new role.
- **An optional `text` of the handler in a rule replaces the whole composed text.**
- **Two messages:** the whole warning at the threshold, and a short one before the last step: "This is your last step. Finish and close your documents now." By the step limit the last step is known; by tokens and time it is an estimate, and an early notice is safer than a missed one.
- `stopWarningText` leaves the preset, and `STOP_WARNING_TEXT_MISSING` goes with it.

## Consequences

- An agent knows how much is left and what to do, whatever the role.
- A specialization's special case, such as a half-applied migration, needs the override.

## Reopen if

Not recorded.
