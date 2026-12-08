# 0027. A finished document cannot be changed

- Status: accepted
- Date: 2026-12-08

## Context

[0028](0028-agents-finish-documents-and-give-verdicts-through-tools.md) checks the form of a document when an agent finishes it. A later edit could break the form, or change a document someone has already read.

## Options considered

- **Clear the flag on any write.** The agent has to finish the document again, and the form is checked again. Rejected by the owner.
- **Leave the flag as it is.** An edit could break the form unseen.
- **Forbid edits but add a tool to reopen a document.** Postponed: it can be added later without breaking anything.

## Decision

- **A finished document cannot be written to, with no exception.** A write is refused with an error code, such as `DOCUMENT_FINISHED`.
- The instruction of the finishing tool tells the agent to finish a document as its last action on it.

## Consequences

- A finished document a reader has seen never changes, and its form check holds for good.
- A problem found after finishing cannot go into that document.
- Writes to the workspace must be intercepted and refused. How to do that in Mastra is not yet checked.

## Reopen if

Agents keep running into the ban in practice: then a tool to reopen a document is added.
