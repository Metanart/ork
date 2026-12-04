# 0021. Modules share one database and relate their records through a graph

- Status: accepted
- Date: 2026-12-04
- Supersedes: [0016](0016-orkestrator-module-graph-and-task-queue.md), [0019](0019-database-module.md)
- Partly supersedes: [0002](0002-modular-monolith-first.md), [0008](0008-module-owns-its-tables.md)

## Context

[0016](0016-orkestrator-module-graph-and-task-queue.md) kept every module from using the tables of another, so that a module could later be moved into a separate service with its data. To keep records of different modules consistent without a shared transaction, it needed holds, a journal of operations, recovery, copies of the state in every module, summaries pulled and reconciled, and a durable task queue for the clean-up. [0019](0019-database-module.md) added a lock across processes for migrations and connections limited to the tables of one module. Two reviews of the epics drafted from these records found them hard to specify and to test.

No application on ork needs to move a module into a separate service now. The first application planned on ork keeps a shared graph: a table of nodes and a table of links, foreign keys from module tables to the nodes, and deletion that cascades through them.

## Options considered

- **Keep 0016 and 0019.** Rejected by the owner: they pay now for moving modules into services, which no application needs, and the protocol is the larger part of the work.
- **Any module may read and reference the tables of any other module, as in the first application.** Not chosen: a dependency between modules would not show in their manifests.
- **Migrations under a lock of their own, with checks of order and of unknown migrations.** Rejected by the owner: not needed now; the migrator of Kysely is enough.
- **Tables created at start when they do not exist, with no migrations.** Rejected: a change of a table would need the database to be dropped.
- **Build the task queue now.** Deferred by the owner: with the shared database the clean-up after a deletion is a cascade in the database, and no application on ork needs durable background work yet.

## Decision

### One database

- The modules of an application share one database. A transaction may cover the tables of several modules.
- A module writes only its own tables. Table names start with the module id (0008).
- A module may read the tables of the modules in its `dependsOn` and reference them with foreign keys. It never reads or references the tables of other modules.
- A module still never imports the code of another module, except the contract and the keys of a module in its `dependsOn` (0002). A lint rule enforces it.
- A list or a screen that shows records of several modules belongs to a module that depends on those modules.

### The graph

- `orkestrator` is a module of ork that holds the graph of records: a table of nodes and a table of links. It holds no business logic and knows no module by name.
- Every record that another module may reference has a node with a UUID, a kind and the module that owns it. The table of the record references its node with a foreign key that deletes the record with the node.
- A link relates two nodes with a role. Deleting a node deletes its links.
- A module creates and deletes its nodes and links through the service of the orkestrator, within its own transaction. Deleting a node deletes, through the foreign keys, the records of every module that reference it.

### The database module

- `database` is a module of ork. The application creates it with its connection settings when it builds its list of modules ([0003](0003-build-time-modules.md)).
- Each module contributes its migrations through an extension point of `database`. In its `start` hook `database` applies them with the migrator of Kysely, each module with its own migration table.
- A module uses the database from its own `start` hook on. All modules share one connection.

### The task queue

- The task queue is deferred until an application on ork needs background work that survives a crash. The Tasks domain of arch stays its starting point.

## Consequences

- Easier:
  - consistency across modules is kept by foreign keys and transactions of the database;
  - deleting a record deletes everything that depends on it in one statement;
  - lists across modules are ordinary queries with joins;
  - the orkestrator and the database module are small.
- Harder:
  - a change of a table breaks the modules that depend on it, so the tables of a module are part of its contract for its dependents;
  - moving a module into a separate service needs its queries and foreign keys to be reworked, which 0002 promised to avoid;
  - two processes that start at the same moment may both try to apply one migration, and one of them fails to start until it is restarted.
- Ruled out: a module writing the tables of another module; a module reading or referencing the tables of a module outside its `dependsOn`; a module importing the code of another module.
- [0017](0017-access-control-module.md) stays. Its points that rest on 0016, the context of an operation and the "private" mark as an attribute of a node, are settled when access control is built.

## Reopen if

- a module has to be moved into a separate service or deployed on its own;
- a change of the tables of one module keeps breaking other modules;
- failed starts from migrations applied by two processes at once happen in practice.
