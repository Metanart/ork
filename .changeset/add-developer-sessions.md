---
'@metanart/agent-pipeline': patch
---

Remind a developer agent that its session is close to the limit of steps, so that it writes `handover.md` and ends with the status `handover`. The `develop-and-review` workflow then starts a new session of the developer that continues from that file, up to a limit of sessions in a round. A session with no result and a round that runs out of sessions fail with the codes `DEVELOPER_RESULT_MISSING` and `DEVELOPER_SESSION_LIMIT_REACHED`.
