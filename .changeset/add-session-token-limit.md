---
'@metanart/agent-pipeline': patch
---

Give a developer session a limit of tokens next to its limit of steps. The handover reminder is sent when the session comes close to either limit, and a session that used all its tokens is stopped before its next step. The `develop-and-review` workflow fails with the code `DEVELOPER_SESSION_STOPPED` when a processor stops a developer session.
