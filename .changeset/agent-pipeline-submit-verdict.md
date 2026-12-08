---
'@metanart/agent-pipeline': minor
---

Let the reviewer give its verdict with the tool `submit-verdict`, `approve` or `request-changes`. The tool checks that the findings of the session, `/session/findings.md`, are finished, that no verdict was submitted yet and that `approve` comes only with findings that say "None", and names the problem by its code (`FINDINGS_NOT_FINISHED`, `VERDICT_ALREADY_SUBMITTED`, `APPROVE_WITH_FINDINGS`) so that the agent can fix it and call again. The runtime keeps the verdict in the request context, readable with `readSessionVerdict`. `readSessionOutcome` reads the outcome of a session from the records of the runtime: the status `done`, `handover` or `unfinished`, the verdict and the finished documents, so that the workflow no longer parses the last text of the agent. The presets stop asking the agents to end with a status or a verdict; `contracts` exports `readContractSection`.
