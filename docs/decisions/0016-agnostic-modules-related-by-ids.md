# 0016. Agnostic modules: records of different modules are related by ids and changed through each module's API

- Status: proposed
- Date: 2026-12-03

## Context

[0002](0002-modular-monolith-first.md) and [0008](0008-module-owns-its-tables.md) forbid a module to use the tables of another module, and forbid foreign keys and joins between them. Applications planned on ork have data that is related across modules. The first of them keeps a graph: a shared table of nodes and a table of links, foreign keys from most module tables to the nodes, deletion that cascades through the nodes, and screens and search that read the tables of every module. A record deleted in one module affects records in others.

The question was whether to relax 0008 for such data, and if not, how records of different modules are related and deleted.

## Options considered

- **Relax 0008: foreign keys and reads allowed only to tables of the modules in `dependsOn`.** Rejected: every module is to be a separate, agnostic entity. With this option the tables of a module become part of its contract, a change of one module breaks its dependents, and a module can no longer be moved out with its data.
- **One transaction across the modules that an operation touches**, possible while all tables live in one database. Rejected by the owner: it does not belong in a modular architecture, and it stops working once a module is moved out.
- **All modules apply a change at once after they agreed (two-phase commit).** Rejected: without a shared transaction a failure in the second phase cannot be undone.
- **Kernel events for the deletion protocol.** Rejected: they are delivered within one process only, and a failing handler is only logged.
- **One module that owns all links between records of different modules (a central graph).** Not chosen: it would know the relations of every module. Assumption: follows from how the owner described the protocol, not confirmed separately.

## Decision

- Every module is a separate, agnostic entity. 0002 and 0008 stay as they are.
- A record of another module is referenced by its id only. It is read and changed only through the API of the module that owns it: its services and extension points.
- A module that references records of another module depends on it and keeps those references in its own tables. The owning module does not know who references its records: the referencing modules contribute handlers to its extension points.
- A record that other modules may reference is deleted in three steps:
  1. **Ask.** The owning module asks every module that contributed to its "before delete" extension point whether the record may go. Before it answers, each of them asks in the same way about its own records that would go with it. The walk stops at cycles and has a timeout. A refusal stops the deletion, and nothing has changed yet.
  2. **Mark.** The owning module marks the record as deleted in its own table. From then on every module treats it as gone, and the queries of every module skip records marked as deleted.
  3. **Clean up.** Each referencing module removes or detaches its own related records through tasks in the shared task queue ([0017](0017-shared-task-queue-module.md)), which retries them until they succeed. The mark stays until the clean-up has finished.
- No transaction spans modules. Kernel events are not used for this protocol.
- A lint rule forbids a module to import the code of another module.

## Consequences

- Easier: a module is changed, tested and moved out on its own; no module knows the tables of another.
- Harder:
  - integrity is kept by code, not by the database: for a while a related record may outlive the record it points to;
  - every query filters out records marked as deleted;
  - a screen that shows records of several modules is assembled from calls to their APIs, not from one query;
  - the protocol has to be written and tested, and every relation needs its handlers.
- Performance: while modules run in one process with an in-process SQLite, the extra calls cost little. They would cost more if the database moved over a network.
- Ruled out: foreign keys, joins and transactions across modules; a module that knows who references its records.

## Reopen if

Not set by the owner yet. Proposed:

- marks of deleted records and related records left behind regularly fall out of step with the data, and the clean-up does not catch up;
- screens or queries assembled from several modules become noticeably slow on real data.
