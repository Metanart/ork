---
'@metanart/kernel': patch
---

Reject a module source that gives something other than an array with `MODULE_SOURCE_FAILED` at `start`, with no cause. Before, an asynchronous source that returned a module namespace object or `undefined` failed `start` with a raw `TypeError`, a static source that is not iterable made `createKernel` throw a raw `TypeError`, a string was split into characters that failed as definitions, and a `Set` was accepted. Creating the kernel still checks nothing.
