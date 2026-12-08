# 0026. The runtime holds whether a document is finished, and a document is unfinished by default

- Status: accepted
- Date: 2026-12-08

## Context

A document cut off by a limit can look complete. A reader then acts on half a plan, or reads an empty list of findings as "nothing is wrong". An agent stopped hard, by the time limit or a failure, can mark nothing.

## Options considered

- **The agent writes a status line into the file.** The agent can forget it or clear it on an incomplete document, the runtime has to parse text, and a hard stop leaves no line at all.
- **The agent passes the list of finished documents in the result of its session.** The check comes after the agent has ended, when nobody can fix the document.

## Decision

- **The runtime keeps a record of every document: its kind, path, origin and whether it is finished.** The content stays in the file.
- **A document an agent writes is unfinished until the agent finishes it** with the tool of [0028](0028-agents-finish-documents-and-give-verdicts-through-tools.md). A document from outside is always finished.
- **The file holds only content for the reader:** the sections of its form and, while unfinished, a "Not covered" section that lists what is missing.
- **A reader learns that a document is unfinished in two ways:**
  - the runtime says so in the message that hands the document over;
  - when a session closes with an unfinished document, a closing handler run by the runtime stamps a mark at the top of the file, for an agent that finds the file by itself.
- `unfinishedGuidance` of a kind is an instruction to the agent and is never written into a file.

## Consequences

- A hard stop cannot leave a document that looks finished.
- The flag has one source, the record of the runtime; the stamp in the file is its imprint after closing.

## Reopen if

Not recorded.
