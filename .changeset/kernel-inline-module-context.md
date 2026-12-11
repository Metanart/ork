---
'@metanart/kernel': patch
---

Describe which modules written right in the module list of an environment kernel get the fields of the context extension. A module written as an object gets them, unless a context extension that reads the manifest is written after the module list. A module that `defineModule` defines there with no context type gets only the base module context, unless the kernel is given the type of the environment, such as `createKernel<IServerContext>({ … })`. Before, the README said that no module written in the module list gets them.
