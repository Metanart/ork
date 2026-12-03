# 0018. Modules reach the database through a database module

- Status: proposed
- Date: 2026-12-03

## Context

[0008](0008-module-owns-its-tables.md) makes the database package infrastructure only: the connection, the dialects and a migration runner with a separate migration table for each module. Each module keeps its own tables, migrations and queries, and table names start with the module id. It does not say how a module reaches the database, who runs the migrations of the modules, or what stops a module from querying the tables of another. `core` ([0016](0016-core-module-graph-and-task-queue.md)) and most modules of an application need the database.

## Options considered

- **The host provides the database as a kernel service.** Not chosen: the database would be the only infrastructure outside the modules ([0001](0001-microkernel.md)), and the host would have to collect and run the migrations of every module itself.
- **The environment adds the database to the module context.** Not chosen: the server environment does not exist yet, and a context extension sees only the manifest of a module, not its migrations.
- **A database module with its own API.** Chosen by the owner.

## Decision

- The database package stays infrastructure only, as 0008 says, and knows nothing of the kernel.
- `database` is a module of ork that connects the package to the kernel. The application creates it with its connection settings, such as the path of the file or the address of the server, when it builds its list of modules ([0003](0003-build-time-modules.md)).
- A module that needs the database depends on `database`.
- Each module contributes its migrations through an extension point of `database`. In its `start` hook `database` runs the migrations of every module in module order, each module with its own migration table.
- A module uses the database from its own `start` hook on, never from `register`, because the migrations have not run yet then.
- A module gets its connection from the service of `database` by naming its own id. The type of that connection holds only the tables of that module. At run time a query to a table that does not start with the id of the module is rejected. A query written as raw SQL is not checked.
- A module that names the id of another module is not stopped: modules are trusted to act on their own behalf, as with the kernel.
- A package used by a module, such as the task queue in `core`, keeps its tables under the id of that module.
- `database` runs on the server side only: in the server and in the Electron main process.

## Consequences

- Easier:
  - the database is reached like any other service, and the migrations of all modules are run in one place;
  - the boundary between the tables of modules is checked at compile time and at run time.
- Harder:
  - every module with data depends on `database`;
  - no module can use the database in its `register` hook;
  - the check of the module id relies on trust, and raw SQL is not checked.

## Reopen if

Not set by the owner yet. Proposed:

- a module needs the database before the `start` hooks run;
- raw SQL or trust in the module id lets a module reach the tables of another in practice.
