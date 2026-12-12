# 0028. Agents finish documents and give verdicts through tools of the pipeline

- Status: accepted
- Date: 2026-12-08

## Context

A developer ends a session with the status "done" or "handover" and a reviewer with the verdict "approve" or "request-changes", both written as free text that the workflow has to parse. The finished flag of [0026](0026-runtime-holds-the-finished-flag.md) needs an action that sets it.

## Options considered

- **A structured output at the end of the session.** The check comes after the agent has ended, when nobody can fix the error, and a document cannot be finished while the work goes on.
- **A verdict as a parameter of the finishing tool.** The tool is common to all kinds, and most `findings`, such as bugs collected from monitoring, have no verdict.

## Decision

- **`finish-document` takes the path of a document of the session and finishes it.** It checks, in order, and returns each problem by code so that the agent can fix it and call again:
  1. the path is a document of this session written by the agent (`UNKNOWN_DOCUMENT`);
  2. the file exists and is not empty;
  3. the form: every section present, none empty or left as its guidance, the size within the limit;
  4. there is no "Not covered" section.
- **`submit-verdict` takes `approve` or `request-changes`.** It checks that the `findings` of the session are finished and that `approve` comes only with no findings. QA's pass or fail uses the same tool.
- **The workflow reads the result of a session from the records of the runtime:** the finished flags and the verdict. The status of a developer follows from the flags: a finished `report` is "done", a finished `handover` without a finished `report` is "handover". The last text of the agent is not parsed.
- The tools are made with Mastra `createTool` and get the session through the request context. `TAgentToolName` grows by the tools of the pipeline, and a preset chooses among them.

## Consequences

- An agent fixes a malformed document within its session.
- A status that contradicts the documents cannot be reported.
- `resolveAgentRuntime` stops rejecting every `toolNames`.

## Reopen if

Not recorded.
