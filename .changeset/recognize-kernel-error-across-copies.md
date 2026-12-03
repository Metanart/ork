---
'@metanart/kernel': patch
---

Let `isKernelError` recognize a kernel error created by another copy of the kernel package loaded in the same process. `instanceof KernelError` stays bound to the class of one copy.
