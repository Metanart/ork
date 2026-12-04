# 0019. Modules reach the database through a database module

- Status: superseded by [0021](0021-modules-share-one-database.md)
- Date: 2026-12-03

## Context

[0008](0008-module-owns-its-tables.md) makes the database package infrastructure only: the connection, the dialects and a migration runner with a separate migration table for each module. Each module keeps its own tables, migrations and queries, and table names start with the module id. It does not say how a module reaches the database, who runs the migrations of the modules, or what stops a module from querying the tables of another. The orkestrator ([0016](0016-orkestrator-module-graph-and-task-queue.md)) and most modules of an application need the database. An application may run several processes over one database, and all of them start at once.

## Options considered

- **The host provides the database as a kernel service.** Not chosen: the database would be the only infrastructure outside the modules ([0001](0001-microkernel.md)), and the host would have to collect and run the migrations of every module itself.
- **The environment hands each module its connection through the context extension.** Not chosen for now: the server environment does not exist yet. It is the way to bind the connection to the id of the module once the environment exists.
- **A database module with its own API.** Chosen by the owner.
- **One designated process runs the migrations, and the others only check that the database is current and refuse to start otherwise.** Not chosen: the deployment would need a process with a role of its own.
- **Every process runs the migrations under a lock that holds across processes.** Chosen: every process starts the same way, whether the application has one process or several.

## Decision

- The database package stays infrastructure only, as 0008 says, and knows nothing of the kernel.
- `database` is a module of ork that connects the package to the kernel. The application creates it with its connection settings, such as the path of the file or the address of the server, when it builds its list of modules ([0003](0003-build-time-modules.md)).
- A module that needs the database depends on `database`.
- Each module contributes its migrations through an extension point of `database`. In its `start` hook `database` runs the migrations of every module in module order, each module with its own migration table.
- `database` runs the migrations under a lock that holds across processes: an exclusive transaction on SQLite, an advisory lock on Postgres. A process that waited for the lock finds the migrations applied and goes on. The lock is part of the database package, because the migration lock of Kysely does nothing on SQLite.
- A process that finds a migration in the database that it does not know refuses to start, so an older version does not run against a newer schema.
- A module uses the database from its own `start` hook on, never from `register`, because the migrations have not run yet then.
- A module gets its connection from the service of `database` by naming its own id. The type of that connection holds only the tables of that module. At run time a query to a table outside the prefix of the module is rejected. A query written as raw SQL is not checked.
- A table of a module is named by the module id with each hyphen turned into an underscore, then two underscores and the name of the table, such as `access_control__roles`. A module id holds no underscore and no two hyphens in a row, so the prefix of one module never starts a table of another.
- A module that names the id of another module is not stopped. This is weaker than the kernel, which binds every module to its own context. Once the server environment exists, it hands each module its connection through the context extension, and naming an id is no longer needed.
- All connections share one driver. On SQLite that is one connection, so a module never calls another module while a transaction of its own is open.
- A package used by a module, such as the task queue in the orkestrator, keeps its tables under the id of that module.
- `database` runs on the server side only: in the server and in the Electron main process.
- The database package is published under `@metanart` with the orkestrator ([0018](0018-publish-to-github-packages-with-changesets.md)), once it has `exports` and `files`.

## Consequences

- Easier:
  - the database is reached like any other service, and the migrations of all modules are run in one place;
  - processes start the same way, and two of them never apply one migration twice;
  - the boundary between the tables of modules is checked at compile time and at run time.
- Harder:
  - every module with data depends on `database`;
  - no module can use the database in its `register` hook;
  - the processes of an application are upgraded together, because an older one refuses a newer schema;
  - the check of the module id relies on trust until the server environment exists, and raw SQL is not checked.

## Reopen if

- a module needs the database before the `start` hooks run;
- raw SQL or trust in the module id lets a module reach the tables of another in practice;
- waiting for the lock of the migrations slows down the start of an application noticeably.
