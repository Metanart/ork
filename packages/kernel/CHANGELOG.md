# @metanart/kernel

## 0.1.1

### Patch Changes

- 3872db2: Report a failed context extension with a message that names the context extension and the module, instead of the message of a failed `register` hook. The code, the module id, the cause and the details of the error are unchanged.

## 0.1.0

### Minor Changes

- e9d2cf0: Let the kernel receive its modules from a module source: a static list or an asynchronous function that returns the list. The kernel calls the function once, when it starts. A failure of the module source rejects `start` with `MODULE_SOURCE_FAILED` and moves the kernel to the failed state. Export the `TModuleSource` type.
- 258be58: Give the host its abilities as methods of the kernel next to `start`, `stop` and `getState`: `provideKernelService`, `declareKernelExtensionPoint`, `getService`, `readContributions` and `publishKernelEvent`. Let the host set the logger and the context extension function as options of kernel creation. A context extension that throws for a module fails the start with `LIFECYCLE_FAILED` for that module. A context extension that returns a base field rejects the start with `DUPLICATE_CONTEXT_FIELD`. Export the `IEnvironmentKernelOptions` and `TContextExtension` types.
- bf58e4d: Export the types of the module context fields from the entry point: `IModuleServices`, `IModuleExtensionPoints`, `IModuleEventBus`, `IModuleContribution` and `TEventHandler`.

### Patch Changes

- 73006a4: Check every module definition against the manifest rules when the kernel starts, whether or not it was created through `defineModule`.
- e86538e: Let `isKernelError` recognize a kernel error created by another copy of the kernel package loaded in the same process. `instanceof KernelError` stays bound to the class of one copy.
- 36d3df8: Remove the event handlers of the modules that were not started when a failed start is rolled back, so that events published during the rollback no longer reach them.
