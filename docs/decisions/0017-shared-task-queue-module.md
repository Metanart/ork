# 0017. A shared task queue module, built from the Tasks domain of arch

- Status: proposed
- Date: 2026-12-03

## Context

The clean-up step of [0016](0016-graph-module-relates-records-of-modules.md), and other background work such as syncs and agent runs, need work that survives a crash and is retried until it succeeds. It has to run on SQLite, in an application of several processes, without a separate server.

arch, another project of the owner, has a Tasks domain that does this for one process:

- workflows of tasks with dependencies between them;
- leases that a running task renews, so the task of a stalled worker returns to the queue;
- retries with an exponential backoff and a limit of attempts;
- finalizers that run when a workflow fails or is cancelled;
- at-least-once execution, so executors are idempotent;
- tests of this behavior.

## Options considered

- **A durable execution engine: Temporal, Restate, Inngest or DBOS.** Rejected: each needs a separate server or Postgres, and each is a central coordinator. That is heavy for a local application on SQLite.
- **A queue on Redis or Postgres, such as BullMQ or pg-boss.** Rejected: they do not run on SQLite.
- **A queue written from scratch.** Rejected: the Tasks domain of arch already does the work and has tests.
- **A queue of its own in each project or module.** Rejected: the same mechanism written again each time.

## Decision

- ork gets a task queue module with no business logic, built from the Tasks domain of arch. It is a module, not a part of the kernel ([0001](0001-microkernel.md)). Modules depend on it and put their own tasks into it.
- The port changes what ties the domain to arch and to one process:
  - modules contribute their task types and executors through an extension point, instead of a closed list of types and one `switch`;
  - executors run in the main thread by default, with access to the context of their module; a worker thread stays an option for heavy work;
  - several processes share one queue: recovery relies on expired leases and each process has an id of its own, instead of treating every running task as orphaned at start;
  - the reference to the sources of arch and the path of an archive stay in arch;
  - data access moves from TypeORM to Kysely ([0009](0009-kysely-sqlite-then-postgres.md)), and the tables take the module id as a prefix ([0008](0008-module-owns-its-tables.md)).
- The tests of the arch domain are carried over as tests of behavior.

## Consequences

- Easier: one mechanism for durable background work in every project made from ork.
- Harder:
  - every executor must be idempotent, because a task may run more than once;
  - many modules depend on the queue, so a change of its API touches all of them;
  - the port needs the changes listed above before the module is usable outside arch.

## Reopen if

Not set by the owner yet. Proposed: work that needs the queue cannot run on SQLite in several processes, or needs a separate server anyway.
