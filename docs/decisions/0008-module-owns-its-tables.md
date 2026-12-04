# 0008. A module owns its tables and migrations

- Status: accepted, partly superseded by [0021](0021-modules-share-one-database.md)
- Date: 2026-12-02

## Context

Modules must not couple through data, and a module has to be extractable into a service together with its data.

## Options considered

- **One shared database package with all schemas and queries.** Rejected:
  - the package would depend on every module;
  - any module could read other modules' tables directly;
  - moving a module out would mean taking its tables and migrations out of the shared package.

## Decision

- `@metanart/database` provides only infrastructure: the connection, the dialects and a migration runner with a separate migration table for each module.
- Each module keeps the types of its tables, its migrations and its queries.
- Table names start with the module id.
- No joins and no foreign keys between tables of different modules. Another module's data is reached only through its services or API and linked by ids.

## Consequences

- Easier: moving a module into a service together with its data.
- Harder: queries across modules; consistency across modules has to be kept through events.

## Reopen if

Queries across modules become a real performance problem.
