---
'@metanart/kernel': minor
---

Run the rollback of a failed `register` or `start` hook in the stopping state, so that its `stop` hooks run under the same rules as when the kernel stops. The kernel now moves from registering or starting to stopping for the rollback and from stopping to failed. During the rollback a `stop` hook may publish events and read contributions also after a `register` failure, and it can no longer subscribe to events, provide services, declare extension points or contribute to them.
