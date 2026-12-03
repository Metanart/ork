# 0016. A graph module relates the records of agnostic modules

- Status: proposed
- Date: 2026-12-03

## Context

[0002](0002-modular-monolith-first.md) and [0008](0008-module-owns-its-tables.md) forbid a module to use the tables of another module, and forbid foreign keys and joins between them. Applications planned on ork have data that is related across modules. The first of them keeps a graph: a shared table of nodes and a table of links, foreign keys from most module tables to the nodes, deletion that cascades through the nodes, and screens and search that read the tables of every module. Its central module imports every other module by name. A record deleted in one module affects records in others.

The question was whether to relax 0008 for such data, and if not, how records of different modules are related, created and deleted, so that it stays clear who started an operation, where it is and what failed, and a crash or two operations at once leave the data consistent.

## Options considered

- **Relax 0008: foreign keys and reads allowed only to tables of the modules in `dependsOn`.** Rejected: every module is to be a separate, agnostic entity. With this option the tables of a module become part of its contract, a change of one module breaks its dependents, and a module can no longer be moved out with its data.
- **One transaction across the modules that an operation touches**, possible while all tables live in one database. Rejected by the owner: it does not belong in a modular architecture, and it stops working once a module is moved out.
- **All modules apply a change at once after they agreed (two-phase commit).** Rejected: without a shared transaction a failure in the second phase cannot be undone.
- **Kernel events for the protocol.** Rejected: they are delivered within one process only, and a failing handler is only logged.
- **No coordinator: each module keeps its references to records of other modules and, before a deletion, asks the modules that reference its records, which ask further.** Rejected by the owner: no single place shows who started an operation, where it is and what failed, so debugging and logging get hard. Every module that references another one also has to depend on it.
- **Fields that apply to records of every module, such as a priority, in a shared table that every module writes.** Rejected: it breaks 0008. Such fields belong to a module of the application that attaches them to nodes as attributes.
- **A search index of all texts kept by the graph module.** Rejected by the owner: each module searches its own tables.

## Decision

### The graph module

- Every module is a separate, agnostic entity. 0002 and 0008 stay as they are.
- The graph module is a module of ork with no business logic. It is not a part of the kernel ([0001](0001-microkernel.md)).
- Every record that another module may reference has a UUID. The keys of external systems, such as the key of a ticket, are ordinary fields.
- The graph module owns two tables:
  - nodes: the UUID of the record, its kind, the module that owns it, its state, the operation that holds it with the time that hold expires, a short summary of the record (title, status, link, whether it is closed, when it last changed), and the attributes that modules attach to it;
  - links between nodes, with a role and the module that created the link.

  The foreign keys between these two tables are allowed: both belong to the graph module.

- The graph module knows no module by name and never imports the code of a module. Modules contribute through its extension points: their kinds, the link roles they allow, the handlers asked before a deletion, the handlers that clean up their own data after it, the handlers that say whether a record exists, and their search. A lint rule forbids a module, the graph module included, to import the code of another module.
- The owning module creates and changes its records. The graph module never writes the tables of another module. On every write the owning module updates the summary of the node through the service of the graph module.
- A module may attach attributes of its own to any node through the service of the graph module. Only that module changes them. Lists and sorting across modules read the summaries and the attributes.
- A relation between records of different modules is a link in the graph. A module that relates its records to records of other modules depends only on the graph module. A module that keeps the UUID of another module's record in its own tables contributes a handler that cleans up its data when that record is deleted.
- Search across modules: each module contributes a search over its own tables. The graph module asks all of them and merges the hits by scoring rules it defines and every module follows.

### States and holds

- A node is in one of four states: creating, active, deleting or deleted.
- Every change of a state is a conditional update in the tables of the graph module: it succeeds only from the expected state, and only when no other operation holds the node.
- An operation that needs a node held by another operation is refused at once and does not wait. The caller retries it later.
- A hold expires. A node whose hold expired is found from the journal and recovered: a creating node as in step 3 of creation, a deleting node goes back to active, a deleted node continues its clean-up.
- A link is created only between two active nodes, checked in the same transaction that creates it. A node that is not active accepts no new link and no change of its summary or attributes.
- Each module protects its own rows in its own transactions, for example when it is asked whether a record may go.

### Creation

1. **Reserve.** The graph module creates the node with a new UUID in the creating state.
2. **Write.** The owning module writes its record with that UUID.
3. **Activate.** The graph module moves the node to active. If the creation stopped before this step, recovery asks the owning module whether the record exists: the node is activated if it does and removed if it does not.

### Deletion

1. **Hold and ask.** The graph module moves the node to deleting and holds it before it asks, so that no new link can appear between the answers and the change. It then asks the owning module and every module whose handlers apply to the record whether it may go. Records that would go with it are held and asked about in the same way. The graph module walks them, stops at cycles and has a timeout. A refusal moves the held nodes back to active, and nothing else has changed.
2. **Mark.** In one transaction of its own the graph module moves the nodes to deleted and removes their links. From then on every module treats the records as gone.
3. **Clean up.** The owning module and the modules with clean-up handlers remove their own data through tasks in the shared task queue ([0017](0017-shared-task-queue-module.md)), which retries them until they succeed. The graph module removes the nodes once the clean-up has finished.

### Operations and processes

- Every operation of the graph module has an operation id, a UUID. It is passed to every handler and every task and written to every log record of the operation. The graph module keeps a journal of operations: who started each one, when, its current step, refusals, failures and the clean-up tasks still open.
- Every process of an application starts the kernel with the full set of modules of the application, because the graph module asks the modules by calling their handlers in its own process.
- No transaction spans modules: the transaction of the graph module covers only its own tables. Kernel events are not used for this protocol.

## Consequences

- Easier:
  - one place shows every relation and every operation, which helps debugging and logging;
  - modules relate their records without depending on each other;
  - the database keeps the links consistent with the nodes;
  - lists and sorting across modules are one query over the summaries and the attributes;
  - a creation or a deletion stopped by a crash is found and finished from the journal.
- Harder:
  - every module depends on the graph module, and a fault in it affects all of them;
  - each owning module has to keep the summaries of its records in step with its data;
  - the graph module has to stay generic: it learns kinds, roles and attributes only from contributions;
  - module data that depends on a record of another module still needs handlers and clean-up tasks;
  - an operation on a held node is refused, so callers have to retry;
  - search across modules depends on every module following the same scoring rules;
  - every process starts every module, small scripts included;
  - data keyed by natural ids has to move to UUIDs.
- Performance: while modules run in one process with an in-process SQLite, the extra calls cost little. They would cost more if the database moved over a network.
- Ruled out: foreign keys, joins and transactions across modules; the graph module writing the data of another module; a module importing the code of another module; a process that runs graph operations without the full set of modules.

## Reopen if

Not set by the owner yet. Proposed:

- the graph module starts to collect business logic of the modules or becomes a bottleneck;
- summaries regularly fall out of step with the data of their modules;
- operations are refused on held nodes so often that retries become a problem.
