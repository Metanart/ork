# 0016. A core module relates the records of modules and runs their background tasks

- Status: proposed
- Date: 2026-12-03

## Context

[0002](0002-modular-monolith-first.md) and [0008](0008-module-owns-its-tables.md) forbid a module to use the tables of another module, and forbid foreign keys and joins between them. Applications planned on ork have data that is related across modules. The first of them keeps a graph: a shared table of nodes and a table of links, foreign keys from most module tables to the nodes, deletion that cascades through the nodes, and screens and search that read the tables of every module. Its central module imports every other module by name. A record deleted in one module affects records in others.

The same applications need background work that survives a crash and is retried until it succeeds: clean-up after a deletion, syncs, agent runs. It has to run on SQLite, in an application of several processes, without a separate server. arch, another project of the owner, has a Tasks domain that does this for one process: workflows of tasks with dependencies, leases that a running task renews, retries with an exponential backoff and a limit of attempts, finalizers that run when a workflow fails or is cancelled, at-least-once execution with idempotent executors, and tests.

The question was whether to relax 0008 for such data, and if not, how records of different modules are related, created and deleted, so that it stays clear who started an operation, where it is and what failed, and a crash or two operations at once leave the data consistent.

## Options considered

- **Relax 0008: foreign keys and reads allowed only to tables of the modules in `dependsOn`.** Rejected: every module is to be a separate, agnostic entity. With this option the tables of a module become part of its contract, a change of one module breaks its dependents, and a module can no longer be moved out with its data.
- **One transaction across the modules that an operation touches**, possible while all tables live in one database. Rejected by the owner: it does not belong in a modular architecture, and it stops working once a module is moved out.
- **All modules apply a change at once after they agreed (two-phase commit).** Rejected: without a shared transaction a failure in the second phase cannot be undone.
- **Kernel events for the protocol.** Rejected: they are delivered within one process only, and a failing handler is only logged.
- **No coordinator: each module keeps its references to records of other modules and, before a deletion, asks the modules that reference its records, which ask further.** Rejected by the owner: no single place shows who started an operation, where it is and what failed, so debugging and logging get hard. Every module that references another one also has to depend on it.
- **Modules may refuse a deletion.** Rejected by the owner after an architecture review. A module could answer "may go" while its own write of a new reference to the record is still uncommitted, so a refusal would need a reservation protocol in every module. The applications in view need no cross-module refusal: removing the related record or only the link covers them. The refusal step brought most of the complexity of the protocol.
- **Fields that apply to records of every module, such as a priority, in a shared table that every module writes.** Rejected: it breaks 0008. Such fields belong to a module of the application that attaches them to nodes as attributes.
- **A search index of all texts kept in core.** Rejected by the owner: each module searches its own tables.
- **The owning module pushes the summary of a record to core after each write.** Rejected: a crash between the write and the push leaves the summary stale for good.
- **A module asks core for the states of its records on every read, or reads only ids that core returns.** Rejected: an extra call on every read, harder pagination, and awkward filters on the module's own fields.
- **Handlers that are plain functions of the same process.** Rejected: a module that contributes them could not be moved into a separate service, as 0002 promises.
- **The graph and the task queue as two modules.** Rejected by the owner: they always go together, one module removes the layering between them, and every application made from ork builds on one foundation.
- **A durable execution engine for background work: Temporal, Restate, Inngest or DBOS.** Rejected: each needs a separate server or Postgres, and each is heavy for a local application on SQLite.
- **A queue on Redis or Postgres, such as BullMQ or pg-boss.** Rejected: they do not run on SQLite.
- **A port of the Tasks domain of arch as it is.** Rejected by the owner: it is tied to arch and to one process. It serves as the starting point of the queue, and its useful parts are reused.
- **A queue of its own in each project or module.** Rejected: the same mechanism written again each time.
- **The queue inside the package of `core`.** Rejected by the owner: the queue has users besides `core`, such as arch and projects not built on ork, and it is tested without the kernel.
- **The graph in a package of its own.** Rejected: nothing uses the graph besides `core`, so a separate package would add a public API to keep stable and a version to release for one user only.

## Decision

### The core module

- Every module is a separate, agnostic entity. 0002 and 0008 stay as they are. This record replaces the consequence of 0008 that consistency across modules is kept through events.
- `core` is a module of ork that holds two things: the graph of records and the task queue. It is not a part of the kernel ([0001](0001-microkernel.md)), and the kernel still connects the modules.
- `core` holds no business logic and nothing besides the graph and the queue. It knows no module by name and never imports the code of a module. It learns kinds, link roles, attributes and task types only from what modules contribute to its extension points.
- A lint rule forbids `core` to import the code of any module, and forbids a module to import the internals of another module. Importing the contract and the keys of a module in `dependsOn` stays allowed (0002).
- Access control ([0017](0017-access-control-module.md)) is a separate module below `core`: `core` depends on it, never the reverse.
- `core` reaches the database through the database module ([0018](0018-database-module.md)), like every other module.
- Every handler and every task executor that a module contributes is asynchronous and takes and returns plain data only. It receives a context of the operation: the operation id and the deadline. The identity of the caller is added to this context once it is decided how it reaches modules ([0017](0017-access-control-module.md)), without changing the modules. A remote implementation can be added later, as for services (0002), without changing the modules. Remote calls are not built now. `core` itself stays in the main application.
- `core` runs on the server side only: in the server and in the Electron main process, not in the web or renderer environment.

### Packages

- The task queue is a package of its own that knows nothing of the kernel. Executors are registered with it through its own API. It can put a task into the queue within a database transaction that the caller gives it.
- The package of `core` holds the graph and connects the queue to the kernel: it declares the extension points, reads the contributions of modules and registers their executors with the queue.
- The graph moves into a package of its own only when something besides `core` needs it.

### Records and the graph

- Every record that another module may reference has a UUID. The keys of external systems, such as the key of a ticket, are ordinary fields.
- `core` owns its tables:
  - nodes: the UUID of the record, its kind, the module that owns it, its state, the operation that holds it with the time that hold expires, a short summary of the record (title, status, link, whether it is closed, when it last changed), and the attributes that modules attach to it;
  - links between nodes, with a role and the module that created the link;
  - the journal of operations and the tables of the task queue.

  The foreign keys between these tables are allowed: they all belong to `core`.

- The owning module creates and changes its records. `core` never writes the tables of another module.
- Each owning module keeps a copy of the state of each of its records in its own table and filters its own reads by it. `core` sets that copy through a handler of the owning module after every change of the state. A call that failed is repeated by recovery from the journal.
- The owning module contributes a handler that returns the summary of a record. After a write the owning module tells `core` that the record changed, and `core` pulls the summary. `core` also reconciles all summaries from time to time, so a lost notice is caught up. Until then a summary may lag behind its record.
- A module may attach attributes of its own to any node through the service of `core`. Only that module changes them. Lists and sorting across modules read the summaries and the attributes.
- A relation between records of different modules is a link in the graph. A module that relates its records to records of other modules depends only on `core`. A module that keeps the UUID of another module's record in its own tables contributes a handler that cleans up its data when that record is deleted.
- Each link role is declared by a module with what a deletion does to it: either the deletion of the node the link points to also deletes the node the link comes from (cascade), or it only removes the link (detach).
- A record is deleted only by its owning module, through `core`. Another module that needs it gone calls a service of the owning module.
- A link is created and removed by the module that created it, or removed by `core` during a deletion. Creating and removing a link are operations in the journal. They ask no module.
- A node whose kind belongs to a module that is no longer in the application is kept, shown as of an unknown kind, never deleted by `core`, and listed in the journal.
- Search across modules: each module contributes a search over its own tables. `core` asks all of them and merges the hits by scoring rules it defines and every module follows.

### States, holds and recovery

- A node is in one of three states: creating, active or deleted.
- Every step of an operation is a compare-and-set in the tables of `core` on the state of the node, the operation that holds it and the expiry of the hold. A step succeeds only if the node is in the expected state and held by this operation with a hold that has not expired, or free when the step takes the hold.
- A hold is a lease: the operation renews it while it runs. An operation that lost its hold stops at its next step.
- An operation that needs a node held by another operation is refused at once and does not wait. The caller retries it later, after a random delay.
- Recovery of an operation whose hold expired is itself an operation. It takes the hold over with its own operation id, so two recoveries of one node cannot run at once, and it finishes or undoes the operation from the journal.
- A link is created only between two active nodes. A node that is not active accepts no new link and no change of its summary or attributes.
- These checks are atomic whatever the database: a single-statement compare-and-set or locks on the rows of the nodes. They are written to hold on SQLite and on Postgres ([0009](0009-kysely-sqlite-then-postgres.md)) alike. They are tested on SQLite now, and on Postgres once that dialect is added.

### Creation

1. **Reserve.** `core` creates the node with a new UUID in the creating state, held by the operation.
2. **Write.** The owning module writes its record with that UUID and with the copy of the state set to creating. Its write for a given UUID is idempotent.
3. **Activate.** `core` moves the node to active, pulls its summary and sets the copy of the state in the owning module to active.

Recovery of a creation asks the owning module whether the record exists. If it does, the creation is activated. If it does not, the node is moved to deleted and cleaned up as in step 3 of deletion, which also removes a record written late. A record whose copy of the state stays creating is never shown by its module.

### Deletion

1. **Hold.** `core` holds the node and, following the links whose role is declared as cascade, every node that goes with it. It stops at cycles. If any of these nodes is held by another operation, the deletion is refused at once and the holds it took are released.
2. **Mark.** In one transaction of its own `core` moves the nodes to deleted, removes their links and puts the clean-up tasks into the queue: one for each owning module and one for each module with a clean-up handler for these records. Then it sets the copies of the state in the owning modules to deleted. From then on every module treats the records as gone.
3. **Clean up.** The tasks remove the data of the modules. Clean-up tasks have no limit of attempts. A task that keeps failing is shown in the journal and can be run again by hand. Clean-up handlers are idempotent and work also when the node is already gone. When every clean-up task of the operation has succeeded, `core` removes the nodes.

### The task queue

- The queue is written anew. The Tasks domain of arch is its starting point, and the useful parts of its code are reused, but it is not ported as it is.
- The first version of the queue has tasks, leases that a running task renews, retries with an exponential backoff, a limit of attempts set per task type (a type may have no limit), workflows of tasks with dependencies between them, and at-least-once execution, so every executor is idempotent. Finalizers are not in it.
- Modules contribute their task types and executors through an extension point of `core`, which registers them with the queue. The name of a task type starts with the id of its module. Task types and their payloads are stored, so an executor stays compatible with the tasks already in the queue.
- Executors run in the main thread by default, with access to the context of their module. A main-thread executor cannot be stopped from outside: when its deadline passes, its result is ignored and logged. Heavy work, which would stall the renewal of leases, runs in a worker thread.
- Several processes share one queue. A task is claimed atomically and carries a token of its own for each dispatch, not one for each process. Recovery relies on expired leases only. A process claims only the task types it has executors for, and its worker loop can be switched off.
- Nothing specific to arch is taken over, such as the reference to the sources of arch or the path of an archive.
- Data access uses Kysely (0009). The tables of the queue belong to `core` and take its id as a prefix (0008).
- The tests of arch are a source of scenarios. The tests of the queue are written against the public API of its package and of `core`, not against repositories or internals.

### Operations, processes and lifecycle

- Every operation of `core` has an operation id, a UUID. It is passed to every handler and every task and written to every log record of the operation. The journal shows who started each operation, when, its current step, its failures and the clean-up tasks still open.
- Every process that runs operations of `core` starts the kernel with the full set of server modules of the application, because `core` calls their handlers.
- `core` starts recovery, reconciliation and its worker loop only after the environment signals that all modules have started, and stops them when the environment signals that stopping begins, before any `stop` hook runs. The environment publishes these signals as kernel events. The kernel does not change.
- No transaction spans modules: the transactions of `core` cover only its own tables. Kernel events carry only the lifecycle signals above, not the protocol.

## Consequences

- Easier:
  - one place shows every relation, every operation and every background task, which helps debugging and logging;
  - every application made from ork builds on one foundation module;
  - modules relate their records without depending on each other;
  - the database keeps the links consistent with the nodes, and putting clean-up tasks into the queue is atomic with the mark;
  - lists and sorting across modules are one query over the summaries and the attributes;
  - a creation or a deletion stopped by a crash is found and finished from the journal;
  - handlers on plain data leave the way open to move a module into a service;
  - the queue is used and tested on its own, also outside ork.
- Harder:
  - every module that relates records or uses the queue depends on `core`, and a fault in it affects all of them;
  - `core` has to stay small and generic, and its name invites putting shared business logic into it;
  - modules still couple through the names of kinds and roles, which the kernel does not check;
  - every owning module keeps a copy of the states of its records and filters its reads by it;
  - summaries may lag until they are pulled or reconciled, and a `status` means different things in different kinds;
  - an operation on a held node is refused, so callers have to retry;
  - search across modules depends on every module following the same scoring rules;
  - every process that runs operations of `core` starts every server module, small scripts included;
  - executors must be idempotent, and stored task types and payloads must stay compatible;
  - the queue is one more package whose public API has to stay stable across its releases;
  - holds expire by the clock, so the processes have to agree on the time;
  - every write of a module is two write transactions, which a single-writer SQLite runs one after another;
  - data keyed by natural ids has to move to UUIDs;
  - `core` cannot be moved out of the main application.
- Performance: while modules run in one process with an in-process SQLite, the extra calls cost little. They would cost more if the database moved over a network.
- Ruled out: foreign keys, joins and transactions across modules; `core` writing the data of another module, knowing a module by name or holding business logic; a module importing the internals of another module; a module refusing a deletion.

## Reopen if

- `core` starts to collect business logic of the modules or becomes a bottleneck;
- summaries regularly fall out of step with the data of their modules;
- operations are refused on held nodes so often that retries become a problem;
- work that needs the queue cannot run on SQLite in several processes, or needs a separate server anyway.
