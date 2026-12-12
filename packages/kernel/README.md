# @metanart/kernel

The shared microkernel of ork. It does three things:

- accepts modules;
- determines the order in which they start;
- organizes how they interact: through services, extension points and events.

The kernel contains no business logic. That lives in modules. The kernel only connects modules and organizes their work, so a module is added without changing the kernel or the other modules, and a need of one module from another goes through a service, an extension point or an event. See [0001](../../docs/decisions/0001-microkernel.md).

The server kernel (`@metanart/server-kernel`) and the web kernel (`@metanart/web-kernel`) are planned to be built on top of this package. Neither package exists yet. They are the environments: each one will add to the module context whatever exists only in its runtime.

## When to use it

Use the kernel to assemble an application from modules that are connected at build time, when the modules must declare their dependencies explicitly and must not reach each other except through the kernel.

The kernel does not do the following. Each item belongs to the code around it or to another package:

- configuration, a logging implementation, HTTP, a database, React and schema validation;
- loading modules at run time or checking the versions of modules against each other;
- hot reload, timeouts of hooks and several instances of one module.

The package works the same on the server, in the browser and in both Electron processes. It has no runtime dependencies, uses no Node or DOM APIs, and its sources compile against the ES2022 standard library only. See [0007](../../docs/decisions/0007-runtime-agnostic-kernel.md).

`@metanart/kernel` is published to GitHub Packages. Its `exports` field points to `dist`, so `pnpm build` has to run before another package of the workspace uses it.

## Concepts

- **Host.** The code that creates the kernel, declares kernel keys and starts it.
- **Environment.** The server kernel or the web kernel, both planned. It sits between the kernel and the modules and extends the module context.
- **Module.** A unit of business logic that the kernel connects.
- **Manifest.** The static description of a module: its id, its version and `dependsOn`, the list of ids of the modules it depends on. A module listed in `dependsOn` is a dependency, and the module that lists it is its dependent.
- **Module definition.** The manifest plus the hooks. `defineModule` validates a definition and returns it frozen.
- **Hook.** A lifecycle function of a module: `register` (required), `start` and `stop` (both optional). A hook may be asynchronous. It receives the module context.
- **Module context.** The object the kernel passes to every hook of one module. It is the only way a module reaches the kernel.
- **Module order.** The order in which modules are registered and started.
- **Key.** A typed, immutable object that identifies a service, an extension point or an event.
- **Service.** An object a module provides under a service key for other modules to use.
- **Extension point.** A named list that its owner declares and other modules contribute to.
- **Event.** A typed in-process message published under an event key. Its value is the payload. A function subscribed to an event is a handler, and the module that subscribed it is the subscriber.
- **Kernel state.** One of the seven values of the kernel lifecycle.
- **Kernel error.** An error thrown by the kernel, with a code from a closed set.

## Modules

### Module id

A module id is made of lowercase Latin letters, digits and hyphens. It starts with a letter, has no double hyphen and no trailing hyphen. The id `kernel` is reserved: it belongs to the kernel and no module can have it.

### Manifest

- The id follows the module id format.
- The version is a non-empty string. The kernel checks only that it is not empty.
- `dependsOn` is a list of module ids. Each id follows the module id format and is not `kernel`. A module cannot depend on itself and an id cannot appear twice.

A module needs no dependency on `kernel` to use kernel keys: see [Access](#access).

### Defining and checking a module

`defineModule` checks the definition and returns a frozen definition that holds only the manifest and the hooks. The result is a copy, so changing the object that was passed in does not change the definition.

The check covers the shape of the definition as well as the manifest rules, because a definition can come from code the types do not reach, such as JavaScript or a module loaded at run time:

- the definition is an object, not an array or a function. Otherwise `INVALID_DEFINITION` with no module id;
- the id is a string, and `dependsOn` is a list of strings. Otherwise `INVALID_ID` or `INVALID_MANIFEST`, as for an id or a list that breaks the manifest rules;
- the version is a string. Otherwise `INVALID_MANIFEST` with the module id;
- `register` is a function, and `start` and `stop` are functions or absent. Otherwise `INVALID_DEFINITION` with the module id.

The hooks of a definition take the base module context, `IModuleContext`, unless a context type is given: it is the default of both `defineModule` and `IModuleDefinition`. A module of an environment gives its context type, such as `defineModule<IModuleContext & IServerContext>(…)`. An environment can give its modules a function of its own:

```ts
const defineServerModule = defineModule<IModuleContext & IServerContext>
```

A module written right in the module list of an environment kernel gets its context type from the context extension only in some forms. Reason: TypeScript types a call written inside the options of `createKernel` before it infers the fields of the environment from the context extension.

- A module written as an object gets the fields the context extension returns, in a static list and in the list of an asynchronous module source. A context extension that reads the manifest is written before `modules`: written after it, it gives the hooks none of its fields.
- A module that `defineModule` defines with no context type gets only the base module context, wherever the context extension is written. It gives its context type, or it is defined by the function of the environment, or the kernel is given the type of the environment: `createKernel<IServerContext>({ … })`.

The kernel does not rely on `defineModule`. At start it checks every definition by the same manifest rules, whether or not the definition came from `defineModule`. Creating a kernel checks nothing: a definition that is invalid fails `start`.

## Keys

### Kinds and ids

There are three kinds of keys, one factory for each: `createServiceKey`, `createExtensionPointKey` and `createEventKey`. A key has a `kind`, an `id`, an `ownerId` and `isKernel`. It is frozen.

The key id has the format `<owner id>.<name>`:

- the owner is the first segment of the key id;
- the name is one or more segments separated by dots, such as `invoice.paid`;
- each segment, the owner included, has the module id format, but the segment `kernel` is allowed. A segment that starts with a digit or ends with a hyphen is not valid;
- an id with no dot, or with an empty segment, is not valid.

A key whose owner is `kernel` is a kernel key. The registries find an entry by the key id, not by the key object, and each kind has its own space of ids.

### The value type

A key carries the type of its value: the service type, the type of a contribution or the type of an event payload. The type is given when the key is created. It exists at compile time only. The kernel does not check at run time what a module provides, contributes or publishes.

- The value type is invariant. A key of one value type is not accepted where a key of another value type is expected, not even a subtype or a supertype. A key of one kind is not accepted where another kind is expected.
- A typed key can come only from a key factory. A plain object with the fields of a key is not a typed key.
- The value type comes from the key only. Providing a service, contributing and publishing an event never infer the type from the value that is passed: a value of another type does not compile.

### Ownership

Only the owner may declare an extension point, provide a service or publish an event under a key. A module owns the keys whose owner is its own id. No module owns a kernel key: only the host declares kernel extension points, provides kernel services and publishes kernel events. A module that acts on a key it does not own, a kernel key included, fails with `KEY_NAMESPACE_MISMATCH`. The host fails with the same code when it provides, declares or publishes under a key that is not a kernel key.

Ownership is checked when a key is used to provide, declare or publish, not when it is created. Any code can create a key with any owner, a `kernel` key or the key of another module, with a key factory.

The checks of ownership and [access](#access) take the owner from the key id, the same id the registries find an entry by. They do not read the `ownerId` and `isKernel` fields of the key object, so an object whose fields name another owner than its id is checked as the key of its id.

## Access

A module may use a key if its owner is:

- the kernel;
- the module itself;
- a module from its `dependsOn`.

Using a key means getting a service, reading or contributing to an extension point, and subscribing to an event. A dependency grants access only to its own keys: if A depends on B and B depends on C, A cannot use the keys of C. A module that is not allowed gets `SERVICE_ACCESS_DENIED`, `EXTENSION_POINT_ACCESS_DENIED` or `EVENT_ACCESS_DENIED`, by the kind of the key.

Each module context holds access that acts on behalf of its own module. A module cannot act on behalf of another module.

## Kernel states

A kernel moves through these states, in this order and without skipping or going back:

created, registering, starting, running, stopping, stopped

When `start` fails before any hook is called, the kernel moves to **failed** from registering. When a `register` or `start` hook fails, it moves from registering or starting to stopping for the rollback, and from stopping to failed. A kernel instance is single-use: from stopped or failed it cannot be started again. Any other move fails with `INVALID_STATE`.

All modules pass through each kernel state together. The kernel allows a kernel action by the state of the whole kernel, not by the hook of the module that acts, and it does not track which hook of which module is running. A module is trusted to act only from its own hooks. Adding a module to a started kernel, or switching one module off, would need a state for each module, and so it is a change of the kernel. See [Limits](#limits).

| Kernel action                      | Who            | Allowed in                               |
| ---------------------------------- | -------------- | ---------------------------------------- |
| providing a service                | module         | registering                              |
| providing a kernel service         | host           | created, registering                     |
| getting a service                  | module or host | registering, starting, running, stopping |
| declaring an extension point       | module         | registering                              |
| declaring a kernel extension point | host           | created, registering                     |
| contributing to an extension point | module         | registering                              |
| reading the contributions          | module or host | starting, running, stopping              |
| subscribing to an event            | module         | registering, starting                    |
| publishing an event                | module or host | starting, running                        |

An action outside its states fails with `INVALID_STATE`. The state is checked first, before ownership, access and existence.

## Lifecycle

### Start

`start` runs these steps in order. The kernel is in the registering state from the first step, and in the starting state from step 7.

1. The kernel moves from created to registering. A kernel in any other state rejects `start` with `INVALID_STATE` and keeps its state, so a second `start` that runs while the first one is not finished is rejected.
2. The kernel gets the module definitions from the [module source](#module-source).
3. It checks every definition by the rules of `defineModule`: see [Defining and checking a module](#defining-and-checking-a-module).
4. It resolves the module order.
5. It builds the module context of every module, in module order. The context extension, when there is one, runs here, once for each module. No hook has run yet.
6. It calls `register` of every module, in module order.
7. It moves to starting and calls `start` of every module, in module order. A module without a `start` hook counts as started.
8. It moves to running.

Hooks run one after another: an asynchronous hook finishes before the next hook is called. A hook that never finishes blocks `start`, because the kernel has no hook timeouts.

If step 2 or a later step fails, the kernel moves to failed, after the [rollback](#failures-of-hooks) when a hook failed, and `start` rejects. A failure of the module source in step 2 rejects with `MODULE_SOURCE_FAILED`. The errors of the checks in steps 3 to 5 reach the caller as they are: `INVALID_ID`, `INVALID_MANIFEST`, `INVALID_DEFINITION`, `DUPLICATE_MODULE`, `MISSING_DEPENDENCY`, `DEPENDENCY_CYCLE`, `DUPLICATE_CONTEXT_FIELD` and `INVALID_CONTEXT_EXTENSION`. No hook is called for any of them, not even for the valid modules. An error from a hook, or one thrown by the context extension, becomes `LIFECYCLE_FAILED`.

### Module order

The module order is topological by `dependsOn`: a module comes after all its dependencies. Modules that are free to go in more than one order keep the order in which they were passed in: of all modules whose dependencies are already in the order, the one that was passed first goes first. The same input always gives the same order. The list is resolved without recursion, so a long chain of dependencies does not overflow the stack.

`register` hooks run in module order, then `start` hooks in the same order. Every `register` hook has run before the first `start` hook. Because of the order, a module that depends on another one sees what that module provided and declared in its `register` hook.

### Failures of hooks

- **A `register` or `start` hook of module N fails.** The kernel calls no further `register` or `start` hook and rolls back, in this order:
  1. It moves to stopping, so the `stop` hooks of the rollback run under the same rules as when the kernel stops.
  2. It stops every module whose `register` it called, in reverse module order, the way [`stop`](#stop) stops a module: the modules that were not started, module N and the modules that were started.
  3. It moves to failed and rejects `start` with `LIFECYCLE_FAILED` with the id of module N and the original cause.

  A failing `stop` hook does not interrupt the rollback. The failures of the rollback are attached to the `LIFECYCLE_FAILED` error as a list of module ids and causes.

  So the kernel calls `stop` of a module once if it called its `register`, whether the hooks of the module finished or not. A `stop` hook releases what its module holds and does not rely on its `start` or `register` having finished.

- **A context extension throws for module X.** It is a failure of X before any hook has run: `LIFECYCLE_FAILED` with the id of X and the original cause, and no hook is called.
- **A context extension returns a base field, or a result that is not a plain object.** `DUPLICATE_CONTEXT_FIELD` or `INVALID_CONTEXT_EXTENSION`, not wrapped in `LIFECYCLE_FAILED`. It is a mistake in how the kernel is set up, like an invalid manifest, not a failure of a hook.

Any value thrown by a hook, or any rejection of an asynchronous hook, is the cause. That includes a kernel error: a module that provides a service from `start` fails `start` with `LIFECYCLE_FAILED` caused by `INVALID_STATE`.

### Stop

`stop` is allowed in the running state only. It moves to stopping, stops every module in reverse module order, one after another, and moves to stopped.

To stop a module, the kernel removes its subscriptions, waits until its event handlers that are still running have finished, and then calls its `stop` hook. So a `stop` hook runs when no handler of its module is running and no new one can start, and when `stop` completes, no handler of any module is running. A handler that never finishes blocks `stop`, because the kernel has no timeouts.

No event can be published in the stopping state, by a module or by the host: `publish` and `publishKernelEvent` reject with `INVALID_STATE`, a `stop` hook included. An event of a module reaches only the module and the modules that depend on it, and those stop before it, so an event published while the kernel stops would reach nobody or only some of them. To tell the modules that the application is stopping, the host publishes a kernel event before it calls `stop`.

An error in a `stop` hook does not prevent stopping the remaining modules. After the last one, `stop` rejects with `STOP_FAILED`, which lists the modules that failed with their causes. The kernel is in the stopped state also then.

## Services

- A module provides a service in the registering state, from a `register` hook, under a key it owns. A key holds one service: a second one fails with `DUPLICATE_SERVICE`.
- The kernel stores the object and gives it out as it is, without a copy.
- A module gets a service under a key it may use. A service that has not been provided fails with `SERVICE_NOT_FOUND`, even if the module may use the key.
- During registering a service exists only after the module that owns it has registered. A module gets the services of its dependencies in its own `register` hook, because the dependencies registered before it. Everything that was provided is available in `start` hooks.
- Kernel services, under `kernel.` keys, are provided by the host. Any module can get them.

## Extension points

- The owner declares an extension point in the registering state, from `register`. A second declaration fails with `DUPLICATE_EXTENSION_POINT`.
- A module contributes to it in the registering state. The owner may contribute to its own extension point. A contribution to an extension point that has not been declared fails with `EXTENSION_POINT_NOT_FOUND`.
- Contributions are read in the starting, running and stopping states. A read in any other state fails with `INVALID_STATE`. Every module that may use the key can read, not only the owner.
- A read returns a frozen list. Each element is a module contribution: the contribution and the id of the module that contributed it. The kernel does not copy or freeze the contributed value.
- Once the registering state is over, the list can no longer change.
- The contributions are in the order they were added. `register` hooks run in module order, so it is module order first, then the order of contributions inside one module.
- Kernel extension points, under `kernel.` keys, are declared by the host. Any module may contribute to them.

## Events

- A module subscribes in the registering and starting states, under a key it may use. A subscription returns a function that removes it.
- Only the owner publishes, in the starting and running states. A module may subscribe to its own events.
- `publish` returns a promise. It completes when every handler has finished, asynchronous ones included. Publishing with no subscribers completes at once.
- The kernel calls the handlers in the order of subscription. It does not wait for a handler to finish before it calls the next one, so asynchronous handlers run side by side. The handlers are those subscribed when the event is published.
- An error of a handler, thrown or as a rejected promise, goes to the logger as an `error` record. It affects neither the publisher nor the other handlers, and the publishing completes successfully. The record carries the key id as `keyId`, the `cause` and the id of the subscriber as `moduleId`.
- If the logger throws while it records the error of a handler, the kernel writes an `error` record to the console with `moduleId`, `keyId`, the `cause` and the error of the logger as `loggerError`, and the publishing still completes when every handler has finished. If the console throws as well, there is nowhere left to report to, and the kernel drops that error.
- When a module stops, the kernel removes all its subscriptions and waits for its handlers that are still running before it calls its `stop` hook.
- Kernel events, under `kernel.` keys, are published by the host. Any module may subscribe to them.

## Logger

A logger has four levels: `debug`, `info`, `warn` and `error`. Each takes a log message and optional log fields, a read-only record of values.

- `createConsoleLogger` returns a frozen logger that writes the message and the fields to the `console` method of the same level. The kernel uses it when the host gives no logger.
- Every module context holds a logger of its own module. It passes each record to the kernel logger with `moduleId` added to the fields. The fields the module passes are kept, except that a `moduleId` field a module passes does not replace its module id.
- The kernel calls the logger itself in one place only: to record the error of an event handler, see [Events](#events). The calls a module makes to its logger are its own, and an error of the logger reaches the module.

## Module context

The module context is built by the kernel for each module at start. It is frozen. Its base fields are:

| Field             | Holds                                                       |
| ----------------- | ----------------------------------------------------------- |
| `moduleId`        | the id of the module                                        |
| `manifest`        | a frozen copy of the manifest                               |
| `services`        | `provide` and `get`, on behalf of the module                |
| `extensionPoints` | `declare`, `contribute` and `read`, on behalf of the module |
| `eventBus`        | `subscribe` and `publish`, on behalf of the module          |
| `logger`          | the logger of the module                                    |

`publish` reports its errors as a rejected promise. The other methods, `provide`, `declare`, `contribute`, `read`, `get` and `subscribe`, throw their errors.

The host methods are not in the context. A module has no access to the host.

### Context extension

An environment adds its own fields to the context through a context extension: a function that receives the manifest of a module and returns an object with extra fields. The kernel calls it once for each module at start and merges the result into the context. It must not return a base field, even one that holds `undefined`: that fails `start` with `DUPLICATE_CONTEXT_FIELD` and the module id.

The result must be a plain object: an object literal or an object without a prototype, whose own fields are all enumerable data fields. The kernel copies these fields into the frozen context, so it rejects what it cannot copy without loss: an instance of a class, whose methods live on its prototype, an array, a field with a getter or a setter, and a field that is not enumerable. Such a result fails `start` with `INVALID_CONTEXT_EXTENSION` and the module id. A field may hold any value, an instance of a class included: the kernel puts that value into the context as it is.

The context extension is typed. A kernel that is given one accepts module definitions whose hooks take the base module context together with the fields the extension returns. A definition whose hooks need a field the extension does not return does not compile. A kernel without a context extension accepts only definitions whose hooks take the base module context.

## Host API

The host reaches everything through the kernel object. There is no separate host object, and the methods are not grouped by unit. Reason: no new entity, and the names stay the ones the kernel units already use. The kernel object is frozen.

| Member                        | Does                                                                            | Allowed in                               |
| ----------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------- |
| `getState`                    | returns the kernel state                                                        | any state                                |
| `start`                       | see [Start](#start)                                                             | created                                  |
| `stop`                        | see [Stop](#stop)                                                               | running                                  |
| `provideKernelService`        | provides a service under a kernel key                                           | created, registering                     |
| `declareKernelExtensionPoint` | declares an extension point under a kernel key                                  | created, registering                     |
| `getService`                  | returns a service under any key, with no check of dependencies                  | registering, starting, running, stopping |
| `readContributions`           | returns the contributions of any extension point, with no check of dependencies | starting, running, stopping              |
| `publishKernelEvent`          | publishes an event under a kernel key                                           | starting, running                        |

The host has no method to subscribe to an event. `start`, `stop` and `publishKernelEvent` report their errors as rejected promises, the other methods throw. `provideKernelService`, `declareKernelExtensionPoint` and `publishKernelEvent` fail with `KEY_NAMESPACE_MISMATCH` when they get a key that is not a kernel key. `getService` and `readContributions` check no ownership. The errors of these key and registry methods carry no module id. The errors of `start` carry a module id where [Errors](#errors) says so.

### Creating the kernel

`createKernel` takes the options and returns the kernel in the created state. It does not call a hook or the module source, and it checks no module definition.

- `modules`: the module source.
- `logger`: optional, the console logger by default.
- `contextExtension`: optional. With it, the options are the environment kernel options.

The logger and the context extension are options of kernel creation and cannot be set later. Reason: the types of the module definitions depend on the context extension, and the module contexts are built before the first hook runs.

### Module source

The module source is what the kernel receives its module definitions from: a static list, or an asynchronous function that returns the list. A static list is only one kind of source. The kernel does not know where a module came from, so loading modules at run time before the kernel starts can be added without changing the kernel or the modules. See [0003](../../docs/decisions/0003-build-time-modules.md).

- A static list is copied when the kernel is created.
- A function is called once, at the start of `start`. If it throws or rejects, `start` rejects with `MODULE_SOURCE_FAILED` and the original cause, and the kernel moves to failed. The errors that checking and resolving the list raise are not wrapped in it.
- The list, static or returned, is an array. A static source that is not an array is kept as it is when the kernel is created, so that creating the kernel checks nothing. If the static source, or what the function returns, is not an array, such as a module namespace object, `undefined` or a `Set`, `start` rejects with `MODULE_SOURCE_FAILED` with no cause, and the kernel moves to failed.

## Errors

Every kernel error is an instance of `KernelError`, which extends `Error`. It has:

- `code`: one of the error codes below, a closed set;
- `moduleId`: the id of the module, where it applies, otherwise `undefined`;
- `cause`: the original error, where there is one;
- `details`: typed extra data, for the codes that have it, otherwise `undefined`.

`isKernelError(error, code)` tells a kernel error with that code from any other error and narrows its type to that code. `isKernelError(error)` tells a kernel error with any code from any other error and narrows its type to `KernelError`, for example to handle every kernel error the same way. Check an error by its code and fields, not by the text of its message. `isKernelError` recognizes a kernel error created by another copy of the package loaded in the same process, while `instanceof KernelError` does not.

| Code                            | When                                                                                                                           | Module id                             | Details                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- | -------------------------------------------------------------------------- |
| `INVALID_ID`                    | a module id or a key id has an invalid format or is not a string, or a module id is the reserved `kernel`                      | only for an invalid id in `dependsOn` |                                                                            |
| `INVALID_MANIFEST`              | a module depends on itself, `dependsOn` is not a list or has a duplicate, or the version is empty or not a string              | yes                                   |                                                                            |
| `INVALID_DEFINITION`            | a module definition is not an object, `register` is not a function, or `start` or `stop` is present and not a function         | when the definition is an object      |                                                                            |
| `DUPLICATE_MODULE`              | two modules have the same id                                                                                                   | yes                                   |                                                                            |
| `MISSING_DEPENDENCY`            | a dependency is missing from the module list                                                                                   | no                                    | `missingDependencies`: every missing pair of `moduleId` and `dependencyId` |
| `DEPENDENCY_CYCLE`              | modules depend on each other in a cycle                                                                                        | no                                    | `cyclePath`: the ids along the cycle                                       |
| `KEY_NAMESPACE_MISMATCH`        | a module declares, provides or publishes under a key it does not own, or the host does so under a key that is not a kernel key | the acting module, none for the host  |                                                                            |
| `SERVICE_NOT_FOUND`             | the service has not been provided                                                                                              | the acting module, none for the host  |                                                                            |
| `DUPLICATE_SERVICE`             | a service is provided twice under the same key                                                                                 | the acting module, none for the host  |                                                                            |
| `SERVICE_ACCESS_DENIED`         | a module gets a service whose key it may not use                                                                               | yes                                   |                                                                            |
| `EXTENSION_POINT_NOT_FOUND`     | the extension point has not been declared                                                                                      | the acting module, none for the host  |                                                                            |
| `DUPLICATE_EXTENSION_POINT`     | an extension point is declared twice                                                                                           | the acting module, none for the host  |                                                                            |
| `EXTENSION_POINT_ACCESS_DENIED` | a module contributes to or reads an extension point whose key it may not use                                                   | yes                                   |                                                                            |
| `EVENT_ACCESS_DENIED`           | a module subscribes to an event whose key it may not use                                                                       | yes                                   |                                                                            |
| `INVALID_STATE`                 | a kernel action or a move of the kernel state in a state that does not allow it                                                | no                                    |                                                                            |
| `LIFECYCLE_FAILED`              | a `register` or `start` hook failed, or the context extension threw                                                            | yes                                   | `failures`: the failures of the rollback                                   |
| `STOP_FAILED`                   | one or more `stop` hooks failed                                                                                                | no                                    | `failures`: every failed module with its `cause`                           |
| `MODULE_SOURCE_FAILED`          | the module source failed to return the module list, or the static list or the returned value is not an array                   | no                                    |                                                                            |
| `DUPLICATE_CONTEXT_FIELD`       | the context extension returns a base field                                                                                     | yes                                   |                                                                            |
| `INVALID_CONTEXT_EXTENSION`     | the context extension returns a result that is not a plain object with enumerable data fields                                  | yes                                   |                                                                            |

An element of `failures` is a failure: the `moduleId` and the `cause`.

## Limits

- **A module acts from its own hooks, by trust.** The kernel allows actions by the kernel state only. It does not stop a module that keeps its context and acts from somewhere else, as long as the state allows the action.
- **The set of modules is fixed at start.** Modules cannot be added to a started kernel or switched off one by one. That needs a state for each module and is a change of the kernel. A kernel instance cannot be started again either.
- **Types are checked at compile time only.** At run time the kernel checks ids, ownership, access and states, not the types of values.
- **A key is identified by its id.** Two keys of one kind created with the same id are the same key for the kernel, whatever their value types, because the value type is checked at compile time only.
- **Not provided yet:**
  - optional dependencies (`optionalDependsOn`);
  - service factories: a service is provided as a ready object;
  - timeouts of hooks and of event handlers, checks of the versions of modules against each other, loading of modules at run time and hot reload.

## Public API

The package has one entry point.

**Functions and classes**

- `createKernel`: creates a kernel.
- `defineModule`: validates a module definition and returns it frozen.
- `createServiceKey`, `createExtensionPointKey`, `createEventKey`: the key factories.
- `createConsoleLogger`: the default logger.
- `KernelError`, `isKernelError`: the kernel error and its check.

**Types**

- Kernel: `IKernel`, `IKernelOptions`, `IEnvironmentKernelOptions`, `TModuleSource`, `TKernelState`.
- Modules: `IModuleManifest`, `IModuleDefinition`, `TModuleHook`.
- Module context: `IModuleContext`, `TContextExtension`, `IModuleServices`, `IModuleExtensionPoints`, `IModuleContribution`, `IModuleEventBus`, `TEventHandler`.
- Keys: `IKey`, `IServiceKey`, `IExtensionPointKey`, `IEventKey`, `TKeyKind`.
- Logger: `ILogger`, `TLogFields`.
- Errors: `TKernelErrorCode`, `TKernelErrorOptions`, `TKernelErrorDetails`, `IKernelErrorDetailsByCode`, `IMissingDependency`, `IStopFailure`.

Everything else stays inside the package: the registries, the resolution of the module order, the kernel state holder, the access rules and the module logger.
