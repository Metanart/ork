---
'@metanart/kernel': patch
---

Accept `moduleId: undefined` in `TKernelErrorOptions`, so code that may have no module id passes it as it is instead of leaving the field out. The error is the same as before: its `moduleId` is `undefined` when no module id is given.
