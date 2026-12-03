---
'@metanart/kernel': minor
---

Let the kernel receive its modules from a module source: a static list or an asynchronous function that returns the list. The kernel calls the function once, when it starts. A failure of the module source rejects `start` with `MODULE_SOURCE_FAILED` and moves the kernel to the failed state. Export the `TModuleSource` type.
