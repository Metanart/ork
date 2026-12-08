---
'@metanart/agent-pipeline': patch
---

Bound the output of one model call and record the token usage of every session. The limits of an agent definition take `maxOutputTokenCount`, sent to the model as the output limit of every step: 32,000 tokens for developers and 16,000 for reviewers. Every `session-finished` record of the task journal carries `usage` with `inputTokens`, `outputTokens`, `cachedInputTokens` and `totalTokens` of the session, also for a session that was stopped or aborted. Records written before keep reading without it.
