# 0004. An own transport-agnostic API layer on zod

- Status: accepted
- Date: 2026-12-02

## Context

The web part of a module calls its server part over HTTP in the web and server variant and in the Electron client, and over IPC in full Electron. Module code must not depend on the transport.

## Options considered

- **oRPC** (contract-first, transport adapters). Rejected: module contracts would be bound to a third-party API, and its Electron IPC support would have to be verified.
- **tRPC.** Rejected: the client needs one combined router type of all modules, which couples modules to each other.
- **ts-rest.** Rejected: tied to HTTP.

## Decision

- Contracts of a module (procedures, events, errors) are described with zod, using the functions of `@metanart/contracts`. Each module keeps its contract with its own code; `@metanart/contracts` holds the contract of no module.
- `@metanart/api` holds a server-side registry of contract implementations with validation of input and output, and a typed client on top of a `Transport` interface.
- Transports are separate entry points of `@metanart/api`: in-process, HTTP server, HTTP client, and later Electron IPC for the main and renderer processes.

## Consequences

- Easier: one contract for all transports; a module moved into a service keeps its contract.
- Harder: the RPC code is ours to maintain.

## Reopen if

Maintaining the layer costs more than adopting a library that supports HTTP and Electron IPC with independent contracts per module.
