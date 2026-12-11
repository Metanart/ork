---
'@metanart/kernel': minor
---

Call `stop` of every module whose `register` the kernel called when a start fails, so that a module releases what it took even if its own hook or the hook of another module failed. After a `register` failure the kernel now stops the failed module and every module registered before it, in reverse module order, and attaches the failures of their `stop` hooks to `LIFECYCLE_FAILED`. After a `start` failure it also stops the failed module and the modules that were not started, not only the started ones. A `stop` hook must release what its module holds without relying on its `start` or `register` having finished.
