---
'@metanart/kernel': minor
---

Let `isKernelError(error)` without a code tell a kernel error with any code from any other error, an error of another copy of the package included, and narrow its type to `KernelError`. Before, telling any kernel error needed `instanceof KernelError`, which misses an error of another copy of the package, or a check for every code.
