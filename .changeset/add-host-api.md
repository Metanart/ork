---
'@metanart/kernel': minor
---

Give the host its abilities as methods of the kernel next to `start`, `stop` and `getState`: `provideKernelService`, `declareKernelExtensionPoint`, `getService`, `readContributions` and `publishKernelEvent`. Let the host set the logger and the context extension function as options of kernel creation. A context extension that throws for a module fails the start with `LIFECYCLE_FAILED` for that module. A context extension that returns a base field rejects the start with `DUPLICATE_CONTEXT_FIELD`. Export the `IEnvironmentKernelOptions` and `TContextExtension` types.
