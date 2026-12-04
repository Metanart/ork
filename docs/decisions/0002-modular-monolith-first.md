# 0002. A modular monolith first, modules extractable into services later

- Status: accepted, partly superseded by [0021](0021-modules-share-one-database.md)
- Date: 2026-12-02

## Context

Some modules may later need to run as separate services. The question was whether to start with microservices or with modules in one process.

## Options considered

- **Microservices from the start.** Rejected: deployment, networking and data consistency problems without a benefit at the start.

## Decision

- Modules of an application run in one process.
- Modules communicate only through their contracts: services, events, extension points and the API. They never import each other's internals or use each other's tables.
- Because of that, a module can later be moved into a separate service by changing only how calls and events are delivered, not the code of the modules.

## Consequences

- Easier: one deployment, simple debugging.
- Harder: the boundaries have to be kept without shortcuts, and the interfaces of the service registry and the event bus have to allow remote implementations.

## Reopen if

A module needs independent deployment or scaling now.
