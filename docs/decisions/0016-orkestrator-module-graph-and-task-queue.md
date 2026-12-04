# 0016. An orkestrator module relates the records of modules and runs their background tasks

- Status: superseded by [0021](0021-modules-share-one-database.md)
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
- **A search index of all texts kept in the orkestrator.** Rejected by the owner: each module searches its own tables.
- **The owning module pushes the summary of a record to the orkestrator after each write.** Rejected: a crash between the write and the push leaves the summary stale for good.
- **A module asks the orkestrator for the states of its records on every read, or reads only ids that the orkestrator returns.** Rejected: an extra call on every read, harder pagination, and awkward filters on the module's own fields.
- **A write of the owning module carries the operation id and is accepted only while the orkestrator still holds the node with it.** Rejected: one more call on every write. A copy of the state that only moves forward and a record that is never created twice for one UUID stop late writes as well.
- **A module keeps the UUID of another module's record without a link, and every reader treats a UUID whose record is gone as absent.** Rejected: the orkestrator could not tell which modules to clean up after, and every reader would have to check each UUID.
- **A cascade link from any node, as long as its role declares cascade.** Rejected: one module could then make the records of another module go with records of a third, which no owner agreed to.
- **Contributed functions that are plain functions of the same process.** Rejected: a module that contributes them could not be moved into a separate service, as 0002 promises.
- **The graph and the task queue as two modules.** Rejected by the owner: they always go together, one module removes the layering between them, and every application made from ork builds on one foundation.
- **A durable execution engine for background work: Temporal, Restate, Inngest or DBOS.** Rejected: each needs a separate server or Postgres, and each is heavy for a local application on SQLite.
- **A queue on Redis or Postgres, such as BullMQ or pg-boss.** Rejected: they do not run on SQLite.
- **A port of the Tasks domain of arch as it is.** Rejected by the owner: it is tied to arch and to one process. It serves as the starting point of the queue, and its useful parts are reused.
- **A queue of its own in each project or module.** Rejected: the same mechanism written again each time.
- **The queue inside the package of the orkestrator.** Rejected by the owner: the queue has users besides the orkestrator, such as arch and projects not built on ork, and it is tested without the kernel.
- **The graph in a package of its own.** Rejected: nothing uses the graph besides the orkestrator, so a separate package would add a public API to keep stable and a version to release for one user only.
- **The name `core`.** Rejected by the owner: the glossary keeps "core" from naming the kernel, and the two would be confused. The name `orkestrator` says that the module directs the other modules one level above the kernel.

## Decision

### The orkestrator module

- Every module is a separate, agnostic entity. 0002 and 0008 stay as they are. This record replaces the consequence of 0008 that consistency across modules is kept through events.
- `orkestrator` is a module of ork that holds two things: the graph of records and the task queue. It is not a part of the kernel ([0001](0001-microkernel.md)), and the kernel still connects the modules. The spelling `orkestrator` is deliberate.
- The orkestrator holds no business logic and nothing besides the graph and the queue. It knows no module that contributes to it by name and never imports the code of such a module. It learns kinds, link roles, attributes and task types only from what modules contribute to its extension points.
- A lint rule forbids the orkestrator to import the code of any module except the contracts and keys of its dependencies, and forbids a module to import the internals of another module. Importing the contract and the keys of a module in `dependsOn` stays allowed (0002).
- Access control ([0017](0017-access-control-module.md)) is a separate module below the orkestrator: the orkestrator depends on it, never the reverse.
- The orkestrator reaches the database through the database module ([0019](0019-database-module.md)), like every other module.
- A function that a module contributes to an extension point of the orkestrator, such as a task executor or the function that returns a summary, is a contributed function. Every contributed function is asynchronous and takes and returns plain data only. Its input and output are contracts of [0004](0004-own-transport-agnostic-api.md) and are validated at the call. It receives an operation context: the operation id and the deadline. The identity of the caller is added to this context once it is decided how it reaches modules (0017), without changing the modules. A remote implementation can be added later, as for services (0002), without changing the modules. Remote calls are not built now. The orkestrator itself stays in the main application.
- The orkestrator never calls a contributed function while a transaction of its own is open. It commits first, then calls. On SQLite all modules share one connection, and a call inside the transaction would wait for that connection forever.
- The orkestrator runs on the server side only: in the server and in the Electron main process, not in the web or renderer environment.

### Packages

- The task queue is a package of its own that knows nothing of the kernel. Executors are registered with it through its own API. It can put a task into the queue within a database transaction that the caller gives it.
- The package of the orkestrator holds the graph and connects the queue to the kernel: it declares the extension points, reads the contributions of modules and registers their executors with the queue.
- The graph moves into a package of its own only when something besides the orkestrator needs it.
- The packages of the queue, the orkestrator and the database module are published under `@metanart`, as [0018](0018-publish-to-github-packages-with-changesets.md) sets for the reusable packages of ork.

### Records and the graph

- Every record that another module may reference has a UUID. The keys of external systems, such as the key of a ticket, are ordinary fields.
- The orkestrator owns its tables:
  - nodes: the UUID of the record, its kind, the module that owns it, its state, the operation that holds it, a short summary of the record (title, status, link, whether it is closed, when it last changed), and the attributes that modules attach to it;
  - links between nodes, with a role and the module that created the link;
  - the journal of operations, which holds the expiry of the hold of each operation, and the tables of the task queue.

  The foreign keys between these tables are allowed: they all belong to the orkestrator.

- The owning module creates and changes its records. The orkestrator never writes the tables of another module.
- Each owning module keeps a copy of the state of each of its records in its own table and filters its own reads by it. The copy only moves forward: creating, then active, then deleted. A change to an earlier state is ignored.
- Every change of the state of a node puts a task into the queue, in the same transaction, that sets the copy in the owning module. The periodic reconciliation also checks the copies.
- The owning module contributes a function that returns the summary of a record. After a write the owning module tells the orkestrator that the record changed, and the orkestrator pulls the summary. A summary is written only if it changed later than the one stored. The orkestrator also reconciles all summaries from time to time, so a lost notice is caught up. Until then a summary may lag behind its record.
- A module may attach attributes of its own to any node through the service of the orkestrator. Only that module changes them. Lists and sorting across modules read the summaries and the attributes.
- A relation between records of different modules is a link in the graph. A module that relates its records to records of other modules depends only on the orkestrator.
- A module that keeps the UUID of another module's record in its own tables also creates a link to that record. It writes its row first, then creates the link, and undoes its write if the link is refused. When the record is deleted, the module that created the link gets a clean-up task. The module reports the foreign UUIDs it keeps during reconciliation, and a UUID without a link, left by a crash between the two steps, gets a clean-up task.
- Each link role is declared by a module with what a deletion does to it: either the deletion of the node the link points to also deletes the node the link comes from (cascade), or it only removes the link (detach).
- A link with a cascade role is created only by the module that owns the node it comes from. A module can make only its own records go with the records of others.
- A record is deleted only by its owning module, through the orkestrator. Another module that needs it gone calls a service of the owning module.
- A link is created and removed by the module that created it, or removed by the orkestrator during a deletion. Creating and removing a link are operations in the journal. They ask no module.
- A node whose kind belongs to a module that is no longer in the application is kept, shown as of an unknown kind, never deleted by the orkestrator, and listed in the journal. A link whose role is unknown is treated as detach.
- Search across modules: each module contributes a search over its own tables. The orkestrator asks all of them and merges the hits by scoring rules it defines and every module follows.

### States, holds and recovery

- A node is in one of three states: creating, active or deleted.
- Every step of an operation is a compare-and-set in the tables of the orkestrator on the state of the node, the operation that holds it and the expiry of the hold of that operation. A step succeeds only if the node is in the expected state and held by this operation with a hold that has not expired, or free when the step takes the hold.
- A hold is a lease: the operation renews it while it runs, with one write to its row in the journal however many nodes it holds. An operation that lost its hold stops at its next step.
- Expiry is computed from the clock of the database, not of a process.
- An operation that needs a node held by another operation is refused at once and does not wait. The caller retries it later, after a random delay.
- Recovery of an operation whose hold expired is itself an operation. It takes the hold over with its own operation id, so two recoveries of one node cannot run at once, and it finishes or undoes the operation from the journal.
- A link is created only between two active nodes. A node that is not active accepts no new link and no change of its summary or attributes.
- These checks are atomic whatever the database. They are written to hold on SQLite and on Postgres ([0009](0009-kysely-sqlite-then-postgres.md)) alike:
  - a step that reads and then writes takes the write lock first on SQLite;
  - a step that checks two nodes, such as the creation of a link, locks the rows of both nodes on Postgres.

  They are tested on SQLite now, and on Postgres once that dialect is added. Tests on SQLite, which runs one writer at a time, cannot show the races that Postgres allows.

### Creation

1. **Reserve.** The orkestrator creates the node with a new UUID in the creating state, held by the operation. The reserve can carry the initial links of the new record.
2. **Write.** The owning module writes its record with that UUID and with the copy of the state set to creating. It writes a record only if no row has that UUID, so a record is never created twice and never brought back after a deletion.
3. **Activate.** In one transaction the orkestrator moves the node to active, creates the initial links, releases the hold and puts the tasks that set the copy and pull the summary into the queue. If a target of an initial link is not active, the creation fails and is undone as in recovery.

A caller may pass an idempotency key with a creation. A creation with a key that the journal already holds returns that creation instead of making a new one, so a caller that got an error and retries makes no duplicate.

Recovery of a creation asks the owning module whether the record exists. If it does, the creation is activated. If it does not, the node is moved to deleted and cleaned up as in step 3 of deletion. The clean-up leaves the marker of a deleted record, so a write that comes late is refused. A record whose copy of the state stays creating is never shown by its module.

### Deletion

1. **Hold.** The orkestrator holds the node and, following the links whose role is declared as cascade, every node that goes with it. It stops at cycles and at nodes of an unknown kind, whose links are only removed. If any of these nodes is held by another operation, the deletion is refused at once and the holds it took are released.
2. **Mark.** In one transaction of its own the orkestrator moves the nodes to deleted, removes their links, releases the holds and puts tasks into the queue: one that sets the copy in each owning module, then one that cleans up in each owning module and in each module that created a link to these nodes. Each owning module treats its records as gone once its copy is set.
3. **Clean up.** The tasks remove the data of the modules. The owning module removes the data of the record and keeps its UUID with the state deleted as a marker. Clean-up tasks have no limit of attempts. A task that keeps failing is shown in the journal and can be run again by hand. Clean-up functions are idempotent and work also when the node is already gone. The deletion ends when every task of the operation has succeeded or was set aside, and then the orkestrator removes the nodes.

### The task queue

- The queue is written anew. The Tasks domain of arch is its starting point, and the useful parts of its code are reused, but it is not ported as it is.
- The first version of the queue has tasks, leases that a running task renews, retries with an exponential backoff up to a cap, a limit of attempts set per task type (a type may have no limit), workflows of tasks with dependencies between them, and at-least-once execution, so every executor is idempotent. Finalizers are not in it.
- Modules contribute their task types and executors through an extension point of the orkestrator, which registers them with the queue. The name of a task type starts with the id of its module. The payload of a task type is a contract of 0004 and is validated when the task is put into the queue and when it runs. Task types and their payloads are stored, so a new version of an executor still reads the payloads already in the queue.
- A task whose type no module of the application contributes is set aside and listed in the journal, and does not hold up the operation it belongs to.
- Executors run in the main thread by default, with access to the context of their module. A main-thread executor cannot be stopped from outside: when its deadline passes, its result is ignored and logged. Heavy work, which would stall the renewal of leases, runs in a worker thread.
- Several processes share one queue. A task is claimed atomically and carries a token of its own for each dispatch, not one for each process. Recovery relies on expired leases only. A process claims only the task types it has executors for, and its worker loop can be switched off.
- Nothing specific to arch is taken over, such as the reference to the sources of arch or the path of an archive.
- Data access uses Kysely (0009). The tables of the queue belong to the orkestrator and take its id as a prefix (0008).
- The tests of arch are a source of scenarios. The tests of the queue are written against the public API of its package and of the orkestrator, not against repositories or internals.

### Operations, processes and lifecycle

- Every operation of the orkestrator has an operation id, a UUID. It is passed to every contributed function and every task and written to every log record of the operation. The journal shows who started each operation, when, its current step, its failures and the tasks still open.
- Every process that runs operations of the orkestrator starts the kernel with the full set of server modules of the application, because the orkestrator calls their contributed functions.
- The orkestrator starts recovery, reconciliation and its worker loop only after the environment signals that all modules have started. It stops them when the environment signals that stopping begins, before any `stop` hook runs. The environment publishes these signals as kernel events, and the signals and their keys are part of the contract of the server environment. The kernel does not change.
- The kernel only logs an error of an event handler, so the orkestrator also writes a failure to start its loops to the journal and tries again.
- On the signal to stop, the orkestrator stops claiming tasks and waits for running executors until their deadlines. A task still running then is left to the expiry of its lease. The `stop` hook of the orkestrator also stops its loops, in case a host stops the kernel without the signal.
- No transaction spans modules: the transactions of the orkestrator cover only its own tables. Kernel events carry only the lifecycle signals above, not the protocol.

## Consequences

- Easier:
  - one place shows every relation, every operation and every background task, which helps debugging and logging;
  - every application made from ork builds on one foundation module;
  - modules relate their records without depending on each other;
  - the database keeps the links consistent with the nodes, and every call to a module after a change of state is put into the queue atomically with that change;
  - lists and sorting across modules are one query over the summaries and the attributes;
  - a creation or a deletion stopped by a crash is found and finished from the journal;
  - contributed functions on validated plain data leave the way open to move a module into a service;
  - the queue is used and tested on its own, also outside ork.
- Harder:
  - every module that relates records or uses the queue depends on the orkestrator, and a fault in it affects all of them;
  - the orkestrator has to stay small and generic;
  - modules still couple through the names of kinds and roles, which the kernel does not check;
  - every owning module keeps a copy of the states of its records, filters its reads by it and keeps a marker of each deleted record;
  - every foreign UUID a module keeps needs a link and a clean-up function;
  - summaries and copies of the state may lag until their tasks run or reconciliation catches them up, and a `status` means different things in different kinds;
  - an operation on a held node is refused, so callers have to retry;
  - search across modules depends on every module following the same scoring rules;
  - every process that runs operations of the orkestrator starts every server module, small scripts included;
  - executors must be idempotent, and stored task types and payloads must stay compatible;
  - the queue, the orkestrator and the database module are published, so their public APIs, the tables of the orkestrator and its migrations are a contract shared by every project, and a new version has to upgrade the database of an older one safely;
  - the signals of the lifecycle are a convention of the environment: the kernel does not enforce them;
  - every write of a module is two write transactions, which a single-writer SQLite runs one after another;
  - data keyed by natural ids has to move to UUIDs;
  - the orkestrator cannot be moved out of the main application.
- Performance: while modules run in one process with an in-process SQLite, the extra calls cost little. They would cost more if the database moved over a network.
- Ruled out: foreign keys, joins and transactions across modules; the orkestrator writing the data of another module, knowing a module that contributes to it by name or holding business logic; a module importing the internals of another module; a module refusing a deletion; a cascade link from a record of another module; a call to a module inside a transaction of the orkestrator.
- Not decided yet: whether other modules with background loops use the same signals of the environment, or the kernel gets lifecycle phases of its own. It is decided when such a module comes.

## Reopen if

- the orkestrator starts to collect business logic of the modules or becomes a bottleneck;
- summaries regularly fall out of step with the data of their modules;
- operations are refused on held nodes so often that retries become a problem;
- work that needs the queue cannot run on SQLite in several processes, or needs a separate server anyway.
