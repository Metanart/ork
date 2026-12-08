# 0030. Stop handlers name the documents they require

- Status: accepted
- Date: 2026-12-08

## Context

Some handlers that run after a stop work from a document of the stopped agent. A preset can pair such a handler with a role that never writes that document.

## Decision

- **The relation `AGENT_DOCUMENT_KINDS_BY_STOP_HANDLER` names the documents a handler requires:**
  - `start-next-from-handover`: `handover`;
  - `escalate`: `report` or `findings`;
  - `resume-current` and `retry`: none.
- **A preset is rejected when a handler requires a document its role does not write.** The reviewer cannot use `start-next-from-handover`; after a stop it can use `retry` or `escalate`.
- **The stop warning asks for the required document through the part of its handler,** not through `unfinishedGuidance`. This is why `handover` has no `unfinishedGuidance`.

## Consequences

- A handler can no longer wait for a document that nobody writes.

## Reopen if

Not recorded.
