---
'@metanart/kernel': minor
---

Wait for the running event handlers of a module before its `stop` hook. To stop a module, the kernel now removes its subscriptions, waits until its handlers that are still running have finished and only then calls its `stop` hook, when the kernel stops and in the rollback of a failed start. A `stop` hook no longer releases resources under a running handler, and no handler runs after `stop` has completed. A module no longer receives the events published while its own `stop` hook runs, its own events included. A handler that never finishes blocks `stop`.
