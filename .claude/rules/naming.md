---
paths:
  - 'packages/**/*.ts'
  - 'packages/**/*.tsx'
  - 'modules/**/*.ts'
  - 'modules/**/*.tsx'
  - 'apps/**/*.ts'
  - 'apps/**/*.tsx'
---

# Naming conventions

A name is part of the design. A reader must be able to tell from a name alone what a thing is and what it does, and one thing has one name everywhere.

## One concept, one word

- Every concept of the project has exactly one term, listed in the glossary. Use that term in identifiers, file names, string literals, error messages and documents. Do not use a synonym.
- A term keeps its full form in identifiers: `ExtensionPoint`, never `Point` or `Extension`.
- The same entity has the same name wherever it appears: as a parameter, a field, a variable and a part of a function or type name.
- A new concept gets a glossary entry in the same change that introduces it. If a concept is not in the glossary and the specification does not name it, report it instead of inventing a term.

## Glossary

| Term                       | Meaning                                                                                                                                                   | In identifiers                                                                         | Do not call it                                      |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------- |
| kernel                     | the instance that accepts modules, orders them and connects them                                                                                          | `kernel`, `Kernel`                                                                     | core, container, app                                |
| host                       | the code that creates the kernel and starts it; the only code that provides kernel services, declares kernel extension points and publishes kernel events | `host`                                                                                 | app, bootstrap, runner                              |
| environment                | the server kernel or the web kernel: what sits between the kernel and the modules and extends the module context                                          | `environment`                                                                          | platform, runtime                                   |
| runtime                    | where code executes: Node or a browser                                                                                                                    | `runtime`                                                                              | environment, platform                               |
| module                     | a unit of business logic the kernel connects; consists of one or more domains                                                                             | `module`                                                                               | plugin, package, extension, domain, feature         |
| orkestrator                | the module of ork that holds the graph of records of modules, one level above the kernel; spelled with a k                                                | `orkestrator`, `Orkestrator`                                                           | core, orchestrator, coordinator, dispatcher         |
| domain                     | a business area inside a module, with its own concepts                                                                                                    | `domain`                                                                               | module, area, context                               |
| feature                    | one capability of a domain                                                                                                                                | `feature`                                                                              | use case, slice, module                             |
| layer                      | the technical role of code inside a feature                                                                                                               | `layer`                                                                                | tier, segment, level                                |
| module id                  | the identifier of a module                                                                                                                                | `moduleId`                                                                             | name, moduleName                                    |
| manifest                   | the static description of a module: id, version, `dependsOn`                                                                                              | `manifest`, `IModuleManifest`                                                          | meta, config, descriptor                            |
| module definition          | the manifest plus the hooks; what `defineModule` returns                                                                                                  | `definition`, `IModuleDefinition`                                                      | spec, descriptor                                    |
| module source              | what the kernel receives its module definitions from: a static list or an asynchronous function that returns the list                                     | `modules`, `moduleSource`, `TModuleSource`                                             | module loader, module provider, module registry     |
| hook                       | a lifecycle function of a module: `register`, `start`, `stop`                                                                                             | `hook`, `TModuleHook`                                                                  | callback, handler                                   |
| module context             | the object the kernel passes to the hooks of a module                                                                                                     | `context`                                                                              | ctx, hook context, api                              |
| base field                 | a field the kernel puts in every module context: `moduleId`, `manifest`, `services`, `extensionPoints`, `eventBus`, `logger`                              | `baseContext`, `IBaseModuleContextOptions` (the options without the context extension) | core field, default field                           |
| environment kernel options | the options of kernel creation that include a context extension                                                                                           | `IEnvironmentKernelOptions`                                                            |                                                     |
| context extension          | the function the host gives the kernel for an environment; it returns the environment fields added to the module context and must not return a base field | `contextExtension`, `TContextExtension`                                                | context factory, context enricher, context provider |
| dependency                 | a module listed in another module's `dependsOn`                                                                                                           | `dependency`, `dependencyId`                                                           | requirement, parent                                 |
| dependent                  | a module that lists this one in its `dependsOn`                                                                                                           | `dependent`                                                                            | child, consumer                                     |
| module order               | the order in which modules are registered and started                                                                                                     | `order`                                                                                | sequence                                            |
| resolution                 | validating the module list and computing the module order                                                                                                 | `resolveModuleOrder`                                                                   | sorting, loading                                    |
| key                        | a typed immutable object that identifies a service, an extension point or an event                                                                        | `key`, `IKey`                                                                          | token, ref, symbol                                  |
| key kind                   | which of the three a key identifies                                                                                                                       | `kind`, `TKeyKind`                                                                     | type                                                |
| key id                     | `<owner id>.<name>`                                                                                                                                       | `keyId`                                                                                | name                                                |
| owner                      | the module, or the kernel, whose id starts the key id                                                                                                     | `owner`, `ownerId`                                                                     | author, provider, parent                            |
| acting module              | the module on whose behalf an action is performed                                                                                                         | `IActingModule`                                                                        | caller, actor, current module                       |
| service                    | an object a module provides under a service key for other modules to use                                                                                  | `service`                                                                              | provider, instance                                  |
| service registry           | the kernel unit that holds the provided services and gives them to modules; its module services act on behalf of one module                               | `registry`, `IServiceRegistry`, `IModuleServices`                                      | container, locator, store                           |
| extension point            | a named list that its owner declares and other modules contribute to                                                                                      | `extensionPoint`, `"extension-point"`                                                  | point, extension, slot                              |
| extension point registry   | the kernel unit that holds the declared extension points and their contributions; its module extension points act on behalf of one module                 | `registry`, `IExtensionPointRegistry`, `IModuleExtensionPoints`                        | container, store                                    |
| contribution               | a value a module adds to an extension point                                                                                                               | `contribution`                                                                         | extension, item, entry                              |
| module contribution        | a contribution together with the id of the module that contributed it                                                                                     | `IModuleContribution`                                                                  | entry, record                                       |
| event                      | a typed in-process message published under an event key                                                                                                   | `event`                                                                                | message, signal                                     |
| payload                    | the value an event carries                                                                                                                                | `payload`                                                                              | data, body                                          |
| handler                    | a function subscribed to an event                                                                                                                         | `handler`                                                                              | listener, callback                                  |
| subscriber                 | the module that subscribed a handler                                                                                                                      | `subscriber`                                                                           | listener                                            |
| subscription               | the link between a handler and an event                                                                                                                   | `subscription`                                                                         | binding                                             |
| event bus                  | the kernel unit that holds subscriptions and delivers published events to handlers; its module event bus acts on behalf of one module                     | `eventBus`, `IEventBus`, `IModuleEventBus`                                             | dispatcher, emitter, broker, hub                    |
| kernel state               | one of the seven values of the kernel lifecycle                                                                                                           | `state`, `TKernelState`                                                                | status, stage, phase                                |
| kernel action              | an operation that is allowed only in some kernel states                                                                                                   | `action`, `TKernelAction`                                                              | operation, command                                  |
| kernel error               | an error thrown by the kernel                                                                                                                             | `KernelError`                                                                          | exception                                           |
| error code                 | the closed set value that identifies what went wrong                                                                                                      | `code`, `TKernelErrorCode`                                                             | type, kind                                          |
| error details              | the typed extra data of an error                                                                                                                          | `details`                                                                              | data, info, meta                                    |
| cause                      | the original error behind an error                                                                                                                        | `cause`                                                                                | reason, inner                                       |
| failure                    | a record of what failed and why; not the thrown error itself                                                                                              | `failure`, `IStopFailure`                                                              | error                                               |
| logger                     | the object that writes log records                                                                                                                        | `logger`, `ILogger`                                                                    | log                                                 |
| log level                  | debug, info, warn or error                                                                                                                                | `level`, `TLogLevel`                                                                   | severity                                            |
| log fields                 | a read-only record of values attached to a log message                                                                                                    | `fields`, `TLogFields`                                                                 | meta, context, extra                                |
| connection                 | the Kysely instance that an application uses to read and write the shared database                                                                        | `connection`                                                                           | client, db, handle                                  |
| connection settings        | the settings an application gives to open a connection: dialect, path and busy timeout                                                                    | `settings`, `IConnectionSettings`                                                      | options, config                                     |
| dialect                    | the kind of database a connection talks to; only `sqlite` for now                                                                                         | `dialect`                                                                              | driver, engine                                      |
| busy timeout               | how long, in milliseconds, a write waits for the lock of another process before it fails                                                                  | `busyTimeout`                                                                          | lock timeout, wait time                             |
| database error             | an error thrown by the database package; its error codes are `TDatabaseErrorCode`                                                                         | `DatabaseError`, `TDatabaseErrorCode`                                                  | exception                                           |

## Verbs

Each verb has one meaning. A function whose behavior does not match the meaning of its verb is misnamed.

| Verb               | Meaning                                                                             | Returns                  | Throws                           |
| ------------------ | ----------------------------------------------------------------------------------- | ------------------------ | -------------------------------- |
| `create`           | builds a new object from its arguments and changes nothing else                     | the new object           | only for invalid arguments       |
| `define`           | takes a declaration written by a module author, validates it and makes it immutable | the frozen declaration   | for an invalid declaration       |
| `assert`           | checks a condition                                                                  | nothing                  | when the condition does not hold |
| `is`, `has`, `can` | answers a yes or no question, with no side effects                                  | a boolean                | never                            |
| `get`              | returns something that must exist                                                   | the thing                | when it is absent or not allowed |
| `find`             | looks for something that may be absent                                              | the thing or `undefined` | never because of absence         |
| `resolve`          | computes a result from a complete input, validating the input                       | the result               | for an invalid input             |
| `freeze`           | makes an immutable copy                                                             | the copy                 | never                            |

Some verbs are fixed by the specification and are used only with their own object:

| Verb                        | Object                                  |
| --------------------------- | --------------------------------------- |
| `provide`                   | a service                               |
| `declare`                   | an extension point                      |
| `contribute`                | a contribution to an extension point    |
| `read`                      | the contributions of an extension point |
| `subscribe`, `unsubscribe`  | a handler to an event                   |
| `publish`                   | an event                                |
| `register`, `start`, `stop` | a module, through its hooks             |
| `transition`                | the kernel state                        |

A provided service is read with `get`, which keeps the meaning it has in the first table and is not limited to services.

Opposites come in fixed pairs: `start` and `stop`, `subscribe` and `unsubscribe`. Do not pair a verb with a different opposite.

In test fixtures: `expect…` asserts inside a test, `capture…` runs code and returns what it threw.

## Forms

- A function is a verb plus its object, in camelCase: `resolveModuleOrder`. A verb from the tables above is used with the meaning given there. Another verb is used only when none of them fits. A method may leave out the object when the object is the thing it belongs to: `readyQueue.push`.
- A boolean variable, field or function starts with `is`, `has` or `can`.
- A collection is a plural noun. A map is named `<values>By<key>`: `nodesById`.
- The identifier of an entity is `<entity>Id`: `moduleId`, `ownerId`. A bare `id` is only the field of the entity it identifies.
- A type alias starts with the prefix `T`, an interface with `I`, a generic type parameter with `G`: `TKernelState`, `ILogger`, `GService`.
- A type name ends with the noun that says what it is: `…Key`, `…Options` for an argument object, `…Details`, `…Code`, `…Kind`, `…State`.
- A generic type parameter says what it stands for: `GService`, `GPayload`, never a single letter.
- An exported primitive constant is in UPPER_SNAKE_CASE: `KERNEL_ID`. Every other constant is in camelCase. A regular expression ends with `Pattern`.
- A string literal of a closed set is in kebab-case: `"extension-point"`. An action reads as verb and object: `"provide-service"`.
- An error code is in UPPER_SNAKE_CASE and reads as an English phrase: `DUPLICATE_SERVICE`, `SERVICE_NOT_FOUND`.
- No abbreviations. The only ones allowed are `id`, the names of the layers `ui`, `api` and `repo`, and the terms the section on components names.
- No single-letter names, not even in a callback.
- `data`, `info`, `item`, `value`, `result`, `object`, `manager`, `helper`, `util`, `handle` and `process` are not names. They are allowed only in code that is generic over what it handles.

## Components

A component is a function that returns what the user sees. Its names follow the terms of the UI library, and these forms replace the ones above where the two differ:

- A component is a noun in PascalCase that says what it is, not what it does: `PaymentForm`. Its file is in kebab-case like any other: `payment-form.tsx`.
- `props` and `ref` are terms of the library and are allowed as names.
- The type of the props of a component is `I<Component>Props`: `IPaymentFormProps`.
- A prop that takes a function to call on a user action is `on<Action>`: `onSubmit`. The function passed to it is named as any other function, by what it does.
- A hook is `use` plus what it provides: `usePaymentStatus`.
- A boolean prop that the component defines starts with `is`, `has` or `can`, as any boolean. A native attribute that the component passes through keeps its own name: `disabled`.

## Files and directories

- File and directory names are in kebab-case.
- In a package a unit lives in a directory named after its concept, a singular noun from the glossary. A plural is used only for a family of sibling things: `keys`. The main file of the unit has the name of its directory: `module-id/module-id.ts`.
- In a module or an application a unit is a file in a layer directory and has no directory of its own: the structure of modules and applications allows no level below the layer.
- A file is named after the concept it holds, never after the technical kind of its contents. No `types.ts`, `utils.ts`, `helpers.ts`, `common.ts`, `constants.ts` or `misc.ts`, and no `index.ts` other than the entry point of a package, a domain or a feature.
- A fixture file is named after what it provides: `recording-logger.ts`.
