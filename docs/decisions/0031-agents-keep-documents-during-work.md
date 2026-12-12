# 0031. Agents keep their documents up to date during the work

- Status: accepted
- Date: 2026-12-08

## Context

An agent that writes its documents only when warned has to think through and write everything at the end, and leaves nothing when it is stopped hard by the time limit or a failure.

## Options considered

- **Only an instruction.** Nearly free, but whether it happens depends on the agent. While the work goes well, an agent has no reason to write a handover.
- **Only a periodic reminder.** Reliable, but every update costs a step and tokens, also for documents whose content grows by itself.

## Decision

Both, each where it fits:

- **The main document of the role** (`report`, `findings`, `analysis`) is kept as the work goes, by instruction: a finding is written when found, a change when made.
- **The `handover` is updated on a periodic reminder,** an ongoing handler `update-checkpoint` that the runtime runs every N steps. A preset sets the interval in `ongoingRules`, sized to the limit: for 30 steps, every 8.

Unfinished documents can be updated freely; only finished ones are immutable, see [0027](0027-finished-documents-are-immutable.md).

## Consequences

- A stop of any kind loses at most one interval of work.
- The stop warning asks the agent to complete and finish its documents, not to write them.
- Presets get `ongoingRules`, and handlers get a kind run by intervals besides those run by a stop.

## Reopen if

Not recorded.
