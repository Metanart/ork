---
'@metanart/agent-pipeline': minor
---

Mark the documents a session leaves unfinished. When a session of an agent built with `createAgentFromPreset` closes, whether it ended normally, at the step, token or duration limit, or with an error of the model, the runtime puts a line at the top of every document the agent writes, at `/session/<kind>.md`, that exists and is not finished: it says that the author was stopped before finishing the document and that its "Not covered" section, if it has one, lists what is missing. A document is marked once, finished documents and missing files stay as they are, and a document that cannot be marked is logged through the logger of the agent without changing the outcome of the session. `workspaces` exports `markUnfinishedDocument`.
