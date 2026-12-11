---
'@metanart/kernel': minor
---

Give the hooks of a module the base module context by default. `defineModule` and `IModuleDefinition` now use `IModuleContext` when no context type is given. Before, the hooks of `defineModule({ register: (context) => … })` got `context: unknown`, even when the definition was written right in the module list of `createKernel`. A module of an environment still gives its context type, such as `defineModule<IModuleContext & IServerContext>(…)`. `IModuleManifest` is exported as before.
