# 0009. Kysely for data access; SQLite now, Postgres later

- Status: accepted
- Date: 2026-12-02

## Context

ork needs SQLite (local data in full Electron) and later Postgres, from TypeScript.

## Options considered

- **Drizzle ORM.** Rejected: the schema is described separately for each database, so supporting both means duplicating it.
- **Prisma.** Rejected: heavier and gives less control over SQL.
- **TypeORM and MikroORM.** Rejected: more verbose and weaker types.

## Decision

- Kysely. The same query and migration code works with both dialects; only the dialect changes when the connection is created. Kysely has a built-in migrator.
- Only the SQLite driver, better-sqlite3, is installed now. Postgres is added later as another dialect.

## Consequences

- Easier: one code path for both databases.
- Harder:
  - table types are written by hand or generated from the database;
  - migrations are written by hand;
  - better-sqlite3 is a native module: pnpm has to be allowed to build it, and it has to be rebuilt for Electron.

## Reopen if

Writing table types and migrations by hand becomes a burden that a schema-first tool would remove.
