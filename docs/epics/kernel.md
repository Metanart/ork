# Epic: `@metanart/kernel` — microkernel

## Goal

Build `@metanart/kernel`, the shared microkernel of ork. It does three things: accepts modules, determines their start order and organizes how they interact. The kernel contains no business logic: that lives in modules.

The server kernel (`@metanart/server-kernel`) and the web kernel (`@metanart/web-kernel`) are built on top of this package and add to the module context whatever exists only in their runtime. The work follows TDD: tests are written before code.

## Decisions

- **Microkernel.** The kernel only connects modules and organizes their work.
- **Own service registry** with typed keys, no DI libraries or decorators.
- **Modules are connected at build time**, Module Federation is not used. The kernel does not know where a module came from, so loading modules at run time, before the kernel starts, can be added later without changing the kernel or the modules. Adding a module to a kernel that has already started is not covered by this: see the next decision.
- **Kernel actions are allowed by the kernel state, not by the phase of the acting module.** All modules pass through each kernel state together, and the kernel does not track which hook of which module is running. A module is trusted to act only from its own hooks. Reason: modules are connected at build time, so one state for the whole kernel is enough, and a phase for each module would add state to every kernel unit with no present use. Consequence: adding a module to a started kernel, or switching one module off, needs a phase for each module and is a change of the kernel.
- **No runtime dependencies**, no Node or DOM APIs: the package works the same on the server, in the browser and in both Electron processes.
- **Language target ES2022**: supported by Node 24, the Chromium inside Electron and modern browsers.
- **API reference point** — the Backstage backend system: typed service references, explicit dependencies, extension points.

## Scope

**In scope:**

- module manifest and module definition;
- module list resolution;
- lifecycle;
- service registry;
- extension points;
- event bus;
- module context and logger;
- module source;
- host API;
- kernel errors.

**Out of scope:**

- configuration, logging implementation, HTTP, database, React, schema validation;
- runtime module loading and module version compatibility checks;
- hot reload, hook timeouts, multiple instances of one module;
- `@metanart/contracts`, `@metanart/api`, `@metanart/database`, `@metanart/server-kernel`, `@metanart/web-kernel` — they have their own epics.

## Kernel rules

This is a summary of the rules that the stories below verify. If a story and the summary disagree, the summary is correct and the story must be fixed.

### Modules

- **Module id:** lowercase Latin letters, digits and hyphens, starts with a letter, no double hyphens and no trailing hyphen. The id `kernel` is reserved.
- **Manifest:** id, version (non-empty string), `dependsOn` — a list of ids. A module cannot depend on itself, duplicates in `dependsOn` are forbidden.
- **Module definition:** the manifest plus hooks `register` (required), `start` and `stop` (optional). Hooks may be asynchronous.
- **The shape of a module definition is checked at run time** together with the manifest rules: the definition is an object, the id is a string, `dependsOn` is a list of strings, the version is a string, `register` is a function, and `start` and `stop` are functions or absent. A definition that is not an object, or a hook that is not a function, is rejected with `INVALID_DEFINITION`; an id, a list or a version of the wrong type is rejected with the code its manifest rule has. Reason: a definition can come from code the types do not reach, such as JavaScript or a module loaded at run time. Before, a missing `register` failed only when the hook was called, after the hooks of other modules had run; a `stop` that is not a function let the kernel start and failed only `stop`; a missing version or an id that is a list was accepted.
- **Module definitions are checked at start**, before the module order is resolved, by the same rules as `defineModule`, whether or not the definition came from `defineModule`. An invalid definition rejects `start` with the error `defineModule` throws for it, the kernel moves to "failed" and no hook is called.
- **Module context** is generic: the kernel provides the base part, and the environment (server or web kernel) adds extra fields. The hooks of a module definition with no context type take the base module context: it is the default of `defineModule` and of the module definition type. Reason: a module that needs only the base context is the common case, and with no default its hooks got `unknown` even inside the module list of `createKernel`. A module of an environment gives its context type.

### Keys

- **Key kinds:** service, extension point, event. Each key is a typed immutable object with an id.
- **Key id format:** `<owner id>.<name>`. The owner is derived from the prefix. Keys with the `kernel.` prefix belong to the kernel. A kernel key is created with a key factory like any other key. Only the host provides a service, declares an extension point or publishes an event under it.
- **Key name:** one or more segments separated by dots, for example `invoice.paid`. Each segment has the module id format; the reserved `kernel` is allowed in a name.
- **Key value type** (service, contribution or payload type) is invariant: a key of one value type is not accepted where a key of another value type is expected, not even a subtype or a supertype. A typed key can be obtained only from a key factory, not from a plain object of the same shape.
- **The value type comes from the key only.** Providing a service, contributing to an extension point and publishing an event never infer the value type from the passed value.
- **Namespace ownership.** Only the owner may declare an extension point, provide a service or publish an event under a key.

### Access

- **A module may use a key** if its owner is the kernel, the module itself or a module from its `dependsOn`.
- **Transitive dependencies grant no access:** if A depends on B and B depends on C, A cannot use C's keys.

### States

- **Kernel states:** created → registering → starting → running → stopping → stopped, plus "failed". The rollback of a failed hook runs in "stopping" and ends in "failed".
- **A kernel instance is single-use:** after stopping or failing it cannot be started again.
- **Services:**
  - modules provide services only in the registering state;
  - the host provides kernel services in the created and registering states;
  - during registering, a service can be obtained only from a module that has already registered.
- **Extension points:**
  - modules declare extension points and contribute only in the registering state;
  - the host declares kernel extension points in the created and registering states;
  - are read only after it;
  - nothing can be contributed once the registering state ends, and every read returns an immutable list.
- **Events:**
  - subscribing — in the registering and starting states;
  - publishing — in the starting and running states.

### Order

- **Module order** is topological by `dependsOn`. Ties keep the order in which modules were passed in, so the result is deterministic.
- **Start:** first `register` of all modules, then `start` of all modules, both in this order.
- **Stop:** `stop` is called in reverse order for every module whose `register` was called: when the kernel stops, and in the rollback of a failed start.
- **Contributions to an extension point** keep the order in which they were added. `register` hooks run in module order, so this is module order first, then contribution order within a module.
- **Event subscribers** are called in subscription order. The kernel does not wait for a handler to finish before it calls the next one, so asynchronous handlers run side by side, and publishing completes when all of them have finished.

### Errors and events

- **A `register` or `start` failure of module N** — no further `register` or `start` is called; the kernel moves to "stopping", so the `stop` hooks of the rollback run under the same rules as when the kernel stops; then every module whose `register` was called is stopped in reverse order, module N and the modules that were not started included, and the kernel goes to "failed".
- **Errors in `stop`** — the remaining modules are still stopped, the errors are collected into one aggregate error.
- **Publishing an event** completes when all handlers have finished.
- **An event handler error** goes to the logger and affects neither the publisher nor other subscribers. If the logger throws while it records the error, the kernel writes the error of the handler and the error of the logger to the console, and publishing still completes when every handler has finished. Reason: the logger belongs to the host, and a failure of it is not something the publishing module can act on; a rejected `publish` that nobody awaits would stop a Node process.
- **When a module stops**, all its subscriptions are removed automatically, and the kernel waits for its handlers that are still running, before it calls its `stop` hook. Reason: a `stop` hook releases what its module holds, so no handler of the module may run while it does or after the kernel has stopped.
- **No event is published in "stopping"**, by a module or by the host, a `stop` hook included: `INVALID_STATE`. Reason: an event of a module reaches only the module and the modules that depend on it, and they stop before it, so an event published while the kernel stops reaches nobody or only some of them. The host tells the modules that the application is stopping with a kernel event it publishes before `stop` ([0016](../decisions/0016-orkestrator-module-graph-and-task-queue.md)).

### Error codes

Every kernel error has a code, a module id (where applicable) and the original cause.

| Code                            | When                                                                                                                                                                                            |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `INVALID_ID`                    | invalid module or key id format, an id that is not a string, a reserved id is used. Carries a module id only for an invalid id in `dependsOn` of a module whose own id is valid                 |
| `INVALID_MANIFEST`              | a module depends on itself, duplicates in `dependsOn`, `dependsOn` that is not a list, a version that is empty or not a string                                                                  |
| `INVALID_DEFINITION`            | a module definition that is not an object, a `register` that is not a function, a `start` or `stop` that is present and not a function; contains the module id when the definition is an object |
| `DUPLICATE_MODULE`              | two modules with the same id                                                                                                                                                                    |
| `MISSING_DEPENDENCY`            | a dependency is missing from the module list; the error lists all missing dependencies                                                                                                          |
| `DEPENDENCY_CYCLE`              | a dependency cycle; the error contains the cycle path                                                                                                                                           |
| `KEY_NAMESPACE_MISMATCH`        | a module declares an extension point, provides a service or publishes an event under a key it does not own, a kernel key included; the host does so under a key that is not a kernel key        |
| `SERVICE_NOT_FOUND`             | the service has not been provided                                                                                                                                                               |
| `DUPLICATE_SERVICE`             | a service is provided twice under the same key                                                                                                                                                  |
| `SERVICE_ACCESS_DENIED`         | a module gets a service whose key it may not use: the owner is neither the kernel, nor the module itself, nor a module from its `dependsOn`                                                     |
| `EXTENSION_POINT_NOT_FOUND`     | the extension point has not been declared                                                                                                                                                       |
| `DUPLICATE_EXTENSION_POINT`     | an extension point is declared twice                                                                                                                                                            |
| `EXTENSION_POINT_ACCESS_DENIED` | a contribution to an extension point, or a read of it, by a module that may not use its key                                                                                                     |
| `EVENT_ACCESS_DENIED`           | a module subscribes to an event whose key it may not use: the owner is neither the kernel, nor the module itself, nor a module from its `dependsOn`                                             |
| `INVALID_STATE`                 | an action in the wrong state: providing a service outside registering, a repeated `start`, etc.                                                                                                 |
| `LIFECYCLE_FAILED`              | a `register` or `start` hook failed, or the context extension threw; contains the module id and the cause                                                                                       |
| `STOP_FAILED`                   | errors during stopping; contains a list of modules and causes                                                                                                                                   |
| `MODULE_SOURCE_FAILED`          | the module source failed to return the module list, or the static list or the returned value is not an array                                                                                    |
| `DUPLICATE_CONTEXT_FIELD`       | the context extension of the environment returns a field the base module context already has; contains the module id                                                                            |
| `INVALID_CONTEXT_EXTENSION`     | the context extension of the environment returns a result that is not a plain object with enumerable data fields; contains the module id                                                        |

## TDD approach

- **Red → green → refactor cycle.**
  - The test is written first. It is run to make sure it fails for exactly the expected reason, not because of a typo or an import.
  - Then the minimal code that makes the test green is written.
  - Then the code is refactored while the tests stay green.
- **Tests verify behavior**, not internals: through the public API of the package or through the API of an internal unit (graph resolution, service registry). Private functions are not tested directly.
- **Errors are checked by code** and fields (module id, cycle path), not by message text.
- **Types are tested too.** Type tests (`*.test-d.ts`, Vitest typecheck mode) verify:
  - inference of the service, contribution and event payload type from a key;
  - a compile error for a wrong type.
- **Call journal.** Test modules are created by factories in `packages/kernel/test/fixtures`. Each factory writes to a shared journal which hook of which module was called — this is how order is verified.
- **Coverage threshold** — 90% of lines and branches for the package. Enforced by `pnpm test`.
- **One story — one commit.** A story is done when tests, `typecheck` and `build` are green.

## Epic definition of done

- All stories K0–K17 are done.
- `pnpm build`, `pnpm typecheck` and `pnpm test` pass from the repository root, the coverage threshold is met.
- `@metanart/kernel` has no runtime dependencies. Its sources compile without Node and DOM types.
- The end-to-end scenario passes both in Node and in a real browser.
- The public API is pinned by a test and described in `packages/kernel/README.md`.

## Stories

Order:

1. K0 → K1.
2. **In parallel**, each needs only K1:
   - K2;
   - K4. It takes modules as a minimal shape of id and `dependsOn`, so it waits for neither K2 nor K3;
   - K13 — kernel states;
   - K15 — logger;
   - K16 — browser test setup.
3. **After K2, in parallel:** K3 and K14 — key access rules.
4. **K5, K6, K7 — in parallel**, once K13 and K14 are done; K7 also needs K15. K3 does not block them.
5. K17 — cleanup before the module context.
6. K8 — the module context and its extension.
7. K9.
8. K10 → K11. They do not depend on each other, but both change kernel creation.
9. K12.

### K0. Infrastructure

**Goal:** the package builds, tests run, shared TypeScript settings are in place.

**Tests first:**

- a smoke test in `packages/kernel` runs from the root and passes;
- a smoke type test runs in typecheck mode.

**Work:**

- Package `packages/tsconfig` (`@metanart/tsconfig`) with the base configuration:
  - `strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`;
  - ESM, `module: nodenext`;
  - `composite` for project references.
- Repository root:
  - `tsconfig.json` with references to the packages;
  - scripts `build` (`tsc -b`), `typecheck`, `test`, `test:watch`;
  - TypeScript, Vitest and `@vitest/coverage-v8` in the root devDependencies.
- Package `packages/kernel` (`@metanart/kernel`):
  - `"type": "module"`, the `exports` field points to `dist` together with types, the `files` field;
  - Vitest configuration with typecheck and the coverage threshold.
- Two TypeScript configurations for the kernel:
  - for sources — `target` ES2022, only the ES2022 standard library, no DOM, and an empty `types` list, so any use of Node or DOM APIs, or of library APIs newer than ES2022, fails to compile;
  - for tests — with Vitest types.

**Done when:**

- `pnpm test` finds and passes the smoke tests;
- `pnpm build` produces `dist/index.js` and `dist/index.d.ts`;
- `pnpm typecheck` is green.

### K1. Kernel errors

**Goal:** a single error class used by all other stories.

**Tests first:**

- an error has a code, a message, an optional module id and the original cause;
- an error is an instance of both `Error` and the kernel error class;
- a helper check "this is a kernel error with code X" distinguishes it from ordinary errors and from errors with another code; without a code, the check distinguishes a kernel error with any code from ordinary errors;
- extra data (cycle path, list of missing dependencies, list of stop errors) is available as typed fields;
- type test: the error code is a closed set, an unknown code does not compile.

**Done when:** all codes from the table are declared and each has a creation test.

### K2. Identifiers and keys

**Goal:** id validation and three kinds of typed keys.

**Tests first:**

- **Valid module ids** are accepted. Rejected with `INVALID_ID`:
  - an empty string;
  - uppercase letters, spaces, dots;
  - a leading digit;
  - a trailing hyphen;
  - a double hyphen;
  - the reserved `kernel`.
- **Key id:**
  - must have the `<owner>.<name>` format, otherwise `INVALID_ID`;
  - the key owner is derived from the prefix;
  - keys with the `kernel.` prefix are marked as kernel keys.
- **Key name:**
  - one segment and several dot-separated segments are accepted, the owner is the first segment;
  - an empty segment, uppercase letters, spaces, a leading digit, a trailing or double hyphen in any segment → `INVALID_ID`.
- **`INVALID_ID` from K2 carries no module id.**
- **Created keys are immutable.**
- **Type tests:**
  - a service key carries the service type, an extension point key carries the contribution type, an event key carries the payload type;
  - a key of one kind cannot be passed where a key of another kind is expected;
  - a key of a subtype is not accepted where a key of its supertype is expected, and the other way round;
  - a plain object with the fields of a key is not accepted as a typed key.

**Done when:** all three key factories are exported from the package.

### K3. Manifest and module definition

**Goal:** the module definition function validates the manifest and returns an immutable definition.

**Tests first:**

- a valid manifest is accepted;
- an invalid module id or an invalid id in `dependsOn`, a missing id and an id that is not a string → `INVALID_ID`;
- self-dependency, a duplicate in `dependsOn`, an empty version, a missing or non-string version, a missing `dependsOn` or one that is not a list → `INVALID_MANIFEST`;
- a definition that is not an object → `INVALID_DEFINITION` with no module id; a missing `register`, a `register` that is not a function, a `start` or `stop` that is present and not a function → `INVALID_DEFINITION` with the module id; `start` and `stop` that hold `undefined` are accepted;
- the type of the module definition requires `register`; `start` and `stop` are optional;
- the result is immutable;
- type test: the module context type is set by the environment parameter, and context fields outside it are not accessible;
- type test: with no context type, the hooks of a definition take the base module context, whether the definition is made by `defineModule`, typed as a module definition or defined in the module list of `createKernel`, and a kernel with a context extension accepts it.

**Done when:** the module definition is exported from the package and an environment can set its own context type.

### K4. Module list resolution

**Goal:** list validation and a deterministic topological order.

**Tests first:**

- **Order:**
  - an empty list → an empty order;
  - a chain, a diamond and unrelated modules produce the correct order;
  - ties keep the order in which modules were passed in;
  - the same input always produces the same output.
- **Errors:**
  - a duplicate id → `DUPLICATE_MODULE` with that id;
  - missing dependencies → `MISSING_DEPENDENCY`, the error lists all "module → what is missing" pairs, not just the first one;
  - a cycle → `DEPENDENCY_CYCLE` with a path like `a → b → c → a`, where each arrow means "depends on"; with several cycles at least one is reported.
- **Load:** a chain of 10,000 modules is resolved without a stack overflow.

**Work:** an iterative Kahn's algorithm with a queue ordered by the original positions.

**Done when:** the resolution unit is the kernel's only source of module order.

### K5. Service registry

**Goal:** providing and obtaining services with ownership, access and state checks.

The registry is tested on its own: the state and the dependency graph are set directly in the test. The integration with the lifecycle is verified in K9.

**Tests first:**

- **Providing and obtaining:**
  - the owner provides, a module depending on the owner gets the same object;
  - a module gets its own service.
- **Rejections:**
  - providing under someone else's key → `KEY_NAMESPACE_MISMATCH`;
  - providing twice → `DUPLICATE_SERVICE`;
  - getting without a dependency on the owner → `SERVICE_ACCESS_DENIED`, even if the service is provided;
  - a transitive dependency grants no access;
  - getting a service that has not been provided → `SERVICE_NOT_FOUND`;
  - providing outside the registering state → `INVALID_STATE`.
- **Kernel services** (`kernel.*` keys) are provided by the host and available to any module.
- **Host state:** the host provides kernel services in the created and registering states, later → `INVALID_STATE`.
- **Isolation:** each module has its own scoped access that knows the module id, and one module cannot act on behalf of another.
- **Type tests:**
  - the type of the obtained service is inferred from the key;
  - providing an object of the wrong type does not compile.

### K6. Extension points

**Goal:** declaring extension points, contributing to them and reading contributions.

The scoped access of a module takes the acting module as id and `dependsOn`, like K5. The registry does not know the module order.

**Tests first:**

- **Main scenario:**
  - the owner declares an extension point, modules depending on the owner add contributions;
  - every module that may use the key, the owner and the modules that depend on it, reads the list with the source module id on each contribution;
  - contributions keep the order in which they were added, across modules and within a module.
- **Rejections:**
  - declaring someone else's key → `KEY_NAMESPACE_MISMATCH`;
  - declaring twice → `DUPLICATE_EXTENSION_POINT`;
  - contributing without a dependency on the owner → `EXTENSION_POINT_ACCESS_DENIED`;
  - contributing to an undeclared extension point → `EXTENSION_POINT_NOT_FOUND`.
- **States:**
  - contributing after the registering state → `INVALID_STATE`;
  - reading before it ends → `INVALID_STATE`;
  - the returned list is immutable.
- **Kernel extension points** (`kernel.*`) are declared by the host, any module may contribute to them.
- **Host state:** the host declares kernel extension points in the created and registering states, later → `INVALID_STATE`.
- **Type test:** a contribution of the wrong type does not compile.

### K7. Event bus

**Goal:** typed in-process events with permission checks and error isolation.

**Tests first:**

- **Delivery:**
  - the owner publishes, subscribers depending on the owner receive the payload in subscription order;
  - the kernel does not wait for a handler to finish before it calls the next one, so asynchronous handlers run side by side;
  - publishing completes only after all handlers, including asynchronous ones;
  - publishing with no subscribers completes successfully.
- **Handler errors:** if one handler throws or returns a rejected promise, the others are still called, publishing completes successfully, and the error goes to the logger with the event id and the subscriber module id.
- **Logger failures:** if the logger throws while it records a handler error, publishing completes successfully after every handler has finished, and the console gets an `error` record with the module id, the key id, the cause and the error of the logger; if the console throws as well, publishing still completes successfully.
- **Rejections:**
  - publishing someone else's event → `KEY_NAMESPACE_MISMATCH`;
  - subscribing without a dependency on the owner → `EVENT_ACCESS_DENIED`.
- **States:** publishing outside the starting and running states → `INVALID_STATE`.
- **Unsubscribing:**
  - the unsubscribe function removes the handler;
  - removing all subscriptions of a module at once works;
  - waiting for the running handlers of a module finishes when they have finished, a failed one included, and does not wait for the handlers of other modules.
- **Kernel events** (`kernel.*`) are published by the host, any module may subscribe to them.
- **Type test:** the event payload type is inferred from the key.

### K8. Module context

**Goal:** assembling the module context and letting the environment extend it.

**Tests first:**

- **Module context** contains the id, the manifest, access to services, extension points and events scoped to this module, and the module child logger from K15.
- **Context extension:**
  - an environment function receives the module and returns extra fields that are added to the context;
  - an attempt to override a base field → `DUPLICATE_CONTEXT_FIELD` with the module id; the code is added to the kernel error codes (K1);
  - a result that is not a plain object with enumerable data fields (an instance of a class, an array, a field with a getter or a setter, a field that is not enumerable) → `INVALID_CONTEXT_EXTENSION` with the module id; the code is added to the kernel error codes (K1). Reason: the kernel copies the fields into the frozen context, and the copy loses the methods of a class, fields that are not enumerable and the getters silently. A field may hold an instance of a class: the kernel puts that value into the context as it is.
- **Type test:** fields added by the environment are visible in module hooks.

### K9. Kernel and lifecycle

**Goal:** creating the kernel, starting and stopping it with all state, rollback and error rules.

Tests use modules from the call journal.

The kernel is created from a static list of module definitions; K10 replaces it with a module source. Until K11 lets the host set them, the kernel uses the console logger (K15) and no context extension. The kernel factory is exported from the package.

**Tests first:**

- **Happy path:**
  - a new kernel is in the "created" state;
  - each hook receives the module context of its module (K8);
  - start: all `register` calls run in topological order before the first `start`, then all `start` calls in the same order; the state is "running";
  - asynchronous hooks run strictly one after another.
- **Stopping:**
  - `stop` is called in reverse order; the state is "stopped";
  - module subscriptions are removed before its `stop`;
  - an event published by a `stop` hook, or by the host while the kernel stops → `INVALID_STATE`, also in the rollback of a failed start;
  - the `stop` of a module is called only after its running handlers have finished, also in the rollback of a failed start.
- **Resolution errors** (K4) during start move the kernel to "failed".
- **Hook failures:**
  - a `register` failure of module X → no further `register` and no `start` is called, `stop` of X and of every module registered before it is called in reverse order, the state is "failed", `LIFECYCLE_FAILED` with id X and the original cause;
  - a `start` failure of module N → every registered module is stopped in reverse order, module N and the modules that were not started included, the state is "failed", `LIFECYCLE_FAILED`;
  - if the rollback also fails, its failures are attached to `LIFECYCLE_FAILED` as typed details: a list of module ids and causes, like the one of `STOP_FAILED`.
- **Stop errors:** errors in `stop` do not prevent stopping the remaining modules, `STOP_FAILED` with the list of modules is thrown, the state is "stopped".
- **Invalid state** — `INVALID_STATE`:
  - a repeated `start`;
  - a concurrent second `start`;
  - `stop` before `start`;
  - `start` after stopping.
- **State rules in integration:**
  - in its `register` hook a module gets the services its dependencies provided in their `register` hooks, even when the modules were passed in another order;
  - a service cannot be provided from `start`;
  - contributions cannot be read during registering, nothing can be contributed after it, and every read returns an immutable list;
  - contributions come in module order, then in contribution order within a module, even when modules were passed in another order;
  - an event cannot be published from `register`.

### K10. Module source

**Goal:** the kernel receives modules through an asynchronous source, and a static list is a special case.

**Tests first:**

- the kernel accepts a static list and preserves module order;
- the kernel accepts an asynchronous source;
- a source failure → `MODULE_SOURCE_FAILED` with the cause, the state is "failed";
- a static source or a returned value that is not an array → `MODULE_SOURCE_FAILED` with no cause at start, the state is "failed"; creating the kernel with a static source that is not an array does not throw.

**Decisions made during delivery, pinned by the tests of the kernel unit:**

- **The option keeps the name `modules`.** It takes a static list or an asynchronous function that returns the list. Reason: by the naming rule a field that holds a module source would be `moduleSource`, but the rename would touch about 90 calls of `createKernel`, and code that passes a list compiles and behaves as before.
- **The source is called once, when the kernel starts, not when it is created.** A second `start` while the source has not returned is rejected with `INVALID_STATE`, and the source is not called again. Reason: the story left both points open, and the tests derived them from the kernel rules.
- **Any failure of the source is `MODULE_SOURCE_FAILED`.** A source that throws synchronously fails like one that rejects. Any error of the source, a kernel error included, becomes the cause of `MODULE_SOURCE_FAILED`, which carries no module id. Reason: the story left it open, and the tests read the meaning of `MODULE_SOURCE_FAILED`, "the module source failed to return the module list", as covering both.
- **A source that gives something other than an array is `MODULE_SOURCE_FAILED` at start.** It has no cause, because nothing was thrown. A static source that is not an array is kept as it is when the kernel is created, so that creating the kernel still checks nothing. Reason: before, a function that returned a module namespace object or `undefined` failed `start` with a raw `TypeError`, a static source that is not iterable made `createKernel` throw a raw `TypeError`, and a string was split into characters that failed as definitions.
- **The errors of the returned list are reported as themselves.** An error of the list, such as `DUPLICATE_MODULE` or `INVALID_MANIFEST`, and a hook failure are not wrapped in `MODULE_SOURCE_FAILED`. No reason was recorded at delivery: the pull request lists it among the changes only.

### K11. Host API

**Goal:** everything the host and the environments (server and web kernels) need to assemble the system.

**Tests first:**

- **Shape:** the host reaches every ability below through the kernel object: options of kernel creation, and methods next to `start`, `stop` and the kernel state. There is no separate host object and the methods are not grouped by unit. Reason: no new entity, and the names stay the ones the kernel units already use.
- **When the kernel is created the host can** set the logger and the context extension function. Both are options of kernel creation and cannot be set later. Reason: the types of the module definitions depend on the context extension, and the module contexts are built before the first hook runs.
- **Before start and during registering the host can:**
  - provide kernel services;
  - declare kernel extension points.
- **Context extension failure:**
  - the context extension runs for every module, in module order, before the first `register` hook. If it throws for module X, no hook of any module has run: the start rejects with `LIFECYCLE_FAILED` with id X and the original cause, and the state is "failed";
  - if the context extension returns a field the base module context already has, or a result that is not a plain object with enumerable data fields, the start rejects with `DUPLICATE_CONTEXT_FIELD` or `INVALID_CONTEXT_EXTENSION` itself, with the module id, not wrapped in `LIFECYCLE_FAILED`; the state is "failed". Reason: it is a mistake in how the kernel is set up, like an invalid manifest, not a failure of a hook.
- **Getting, reading and publishing.** The host gets services and reads contributions without dependency checks, in the same states as a module (K13):
  - the host gets any service from the registering state on;
  - the host reads the contributions of any extension point from the starting state on;
  - the host publishes kernel events in the starting and running states;
  - all three end with the stopping state.
- **Kernel state** is readable.
- **Isolation:** modules have no access to the host API — it is not in the module context.
- **Type test:**
  - a kernel given a context extension accepts module definitions whose hooks take the base module context together with the fields the context extension returns;
  - a module definition whose hooks need a field the context extension does not return does not compile;
  - a kernel without a context extension accepts only module definitions whose hooks take the base module context;
  - a module written as an object in the module list of a kernel given a context extension gets the fields the extension returns, unless the extension reads the manifest and is written after the module list; a module that `defineModule` defines there with no context type gets them only when the kernel is given the type of the environment.

### K12. End-to-end scenario and public API

**Goal:** verify the kernel as a whole and pin the public API.

**Tests first:**

- **End-to-end scenario** with four test modules: `users`, `billing` (depends on `users`), `notifications` (subscribed to `billing` events), `shell` (declares a menu extension point, the others add items to it). The scenario:
  - start;
  - obtaining services;
  - publishing and receiving events;
  - reading the menu;
  - stop.
- **Browser run:** the end-to-end scenario also runs in Vitest browser mode in a headless browser.
- **Public API:** a test compares the package's export list with the approved one, so nothing extra leaks out by accident.

**Work:**

- The end-to-end scenario uses the browser test setup from K16.
- `packages/kernel/README.md` with the kernel concepts and rules, without code examples.

**Done when:** the conditions of "Epic definition of done" are met.

### K13. Kernel states

**Goal:** one unit that holds the kernel state, its allowed transitions and the states in which each kernel action is allowed.

**Tests first:**

- **States:** created, registering, starting, running, stopping, stopped, failed. A new state holder is in "created".
- **Allowed transitions:**
  - created → registering → starting → running → stopping → stopped;
  - to "failed" from created, registering and starting;
  - for the rollback of a failed hook: registering → stopping and starting → stopping, then stopping → failed.
- **Any other transition → `INVALID_STATE`**, including moving back, skipping a state and leaving "stopped" or "failed": a kernel instance is single-use.
- **States of actions.** An action outside its states → `INVALID_STATE`:

  | Action                                    | Allowed in                               |
  | ----------------------------------------- | ---------------------------------------- |
  | providing a service                       | registering                              |
  | providing a kernel service (host)         | created, registering                     |
  | obtaining a service                       | registering, starting, running, stopping |
  | declaring an extension point              | registering                              |
  | declaring a kernel extension point (host) | created, registering                     |
  | contributing to an extension point        | registering                              |
  | reading contributions                     | starting, running, stopping              |
  | subscribing to an event                   | registering, starting                    |
  | publishing an event                       | starting, running                        |

- **Type test:** states and actions are closed sets, an unknown state or action does not compile.

**Done when:** K5, K6, K7 and K9 take the kernel state and the states of actions only from this unit.

### K14. Key access rules

**Goal:** one unit that decides whether a module owns a key and whether it may use it, for all three key kinds.

The acting module is given as a minimal shape of id and `dependsOn`, so the unit does not wait for K3.

**Tests first:**

- **Ownership:**
  - a module owns the keys whose owner is its id;
  - a key of another module → `KEY_NAMESPACE_MISMATCH` with the acting module id;
  - a kernel key → `KEY_NAMESPACE_MISMATCH` for any module: only the host provides a kernel service, declares a kernel extension point and publishes a kernel event.
- **Access:**
  - allowed for the module's own keys, kernel keys and keys of modules in its `dependsOn`;
  - denied for keys of a transitive dependency and of an unrelated module;
  - the error code follows the key kind: `SERVICE_ACCESS_DENIED`, `EXTENSION_POINT_ACCESS_DENIED` or `EVENT_ACCESS_DENIED`, with the acting module id.

**Done when:** K5, K6 and K7 take ownership and access decisions only from this unit.

### K15. Logger

**Goal:** the logger interface, the default `console` logger and the module child logger.

**Tests first:**

- **Interface:** levels debug, info, warn and error. Each takes a message and optional fields — a read-only record of values.
- **Console logger:** each level writes the message and the fields to the `console` method of the same level. `console` is an external boundary and is replaced in tests.
- **Module child logger:**
  - adds `moduleId` to the fields of every record and keeps the fields passed by the caller;
  - a `moduleId` field passed by the caller does not replace the module id;
  - verified with a test logger that collects records.
- **Type test:** a logger object without one of the levels does not satisfy the interface.

The sources still compile without Node and DOM types (K0).

**Done when:** the logger interface and the console logger are exported from the package; the child logger is an internal unit for K7 and K8.

### K16. Browser test setup

**Goal:** `pnpm test` runs selected kernel tests in a headless browser as well as in Node, so K12 only adds its scenario.

**Tests first:**

- a smoke test selected for both runtimes runs twice in `pnpm test`: once in Node and once in a headless browser, as two separate Vitest projects;
- the smoke test proves its runtime: in the browser project a browser-only global is present, in the Node project it is absent;
- other kernel tests keep running only in Node.

**Work:**

- Vitest browser mode with a headless browser provider; the provider is a dev dependency only.
- Installing the headless browser, if it needs a separate step, is a package script, not a manual action.

**Done when:**

- `pnpm test` runs both projects and the coverage threshold still holds;
- `pnpm typecheck` and `pnpm build` are green and the build output does not change;
- `@metanart/kernel` still has no runtime dependencies.

### K17. Cleanup before the module context

**Goal:** close the review findings left open by K3, K5, K6, K7 and K15 before K8 hands the units to modules.

**Tests first:**

- **Module child logger** (K15): the logger returned for a module is frozen, like the console logger.
- **Error checks in existing tests:**
  - the event bus tests that check `moduleId` on a rejected promise also check the error code;
  - the test for a kernel service provided twice checks that the error carries no module id.

**Work** (no behavior change; the existing tests stay green):

- **One place for the module id rules.** The K3 check of an id in `dependsOn` repeats the format and reserved-id checks of the module id unit. It reuses that unit instead. `INVALID_ID` for an id in `dependsOn` still carries the id of the defined module.
- **One log level type.** `TLogLevel` is declared once, in the logger unit, and the recording logger fixture uses it. The module child logger builds its four levels the same way the console logger does, without repeating them.
- **Names** follow `.claude/rules/naming.md`:
  - the event bus helper that returns the subscriptions of a key does not use `read`, which belongs to extension point contributions;
  - the event bus function that delivers a published event names its object;
  - the test helpers repeated in the service registry, extension point and event bus tests (the kernel state paths, moving a state holder to a state, creating an acting module) move to one fixture in `test/fixtures`, with a map named `<values>By<key>` and functions named verb plus object.
- **Glossary:** `.claude/rules/naming.md` gets entries for the service registry (`IServiceRegistry`, `IModuleServices`), the extension point registry (`IExtensionPointRegistry`, `IModuleExtensionPoints`) and a module contribution (`IModuleContribution`), with the names the code already uses.

**Done when:** every item above is done, the public API of the package is unchanged, and `pnpm test`, `pnpm typecheck` and `pnpm build` are green.

## Deferred

- **Optional dependencies (`optionalDependsOn`)** — a separate story once decided. Affects resolution, access rules and order.
- **Service factories** (created on first request) — in the first version a service is provided as a ready object.
- **Hook timeouts, module version compatibility checks, runtime module loading, hot reload.**
