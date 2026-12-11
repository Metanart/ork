---
'@metanart/kernel': minor
---

Reject publishing an event in the stopping state. An event of a module reaches only the module and the modules that depend on it, and those stop before it, so an event published while the kernel stops reached nobody or only some of them, and the publishing still completed successfully. Now `publish` of a module and `publishKernelEvent` of the host reject with `INVALID_STATE` in the stopping state, a `stop` hook included, when the kernel stops and in the rollback of a failed start. To tell the modules that the application is stopping, the host publishes a kernel event before it calls `stop`. The rollback no longer removes the subscriptions of the modules that were not started before it stops the modules, because nothing can be published during the rollback.
