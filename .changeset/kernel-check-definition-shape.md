---
'@metanart/kernel': minor
---

Check the shape of a module definition at run time, in `defineModule` and at `start`, before any hook runs. A definition that is not an object, a `register` that is not a function, or a `start` or `stop` that is present and not a function is rejected with the new error code `INVALID_DEFINITION`. An id that is not a string is rejected with `INVALID_ID`; a version that is not a string and a `dependsOn` that is not a list are rejected with `INVALID_MANIFEST`. Before, a missing `register` failed only when the hook was called, after the hooks of other modules had run; a `stop` that is not a function let the kernel start and failed only `stop`; a missing version or an id that is a list was accepted; a missing `dependsOn` or a `null` in the module list failed with a raw `TypeError`.
