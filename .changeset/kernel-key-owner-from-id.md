---
'@metanart/kernel': patch
---

Take the owner of a key from its id when the kernel checks ownership and access, instead of the `ownerId` and `isKernel` fields of the key object. An object whose fields name another owner than its id no longer lets a module get a service, read or contribute to an extension point or subscribe to an event of a module it does not depend on, provide, declare or publish under a key of another module or of the kernel, nor lets the host provide, declare or publish under a key of a module.
