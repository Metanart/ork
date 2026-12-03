# 0006. Three build variants, the transport is chosen by the application

- Status: accepted
- Date: 2026-12-02

## Context

The owner requires three build variants:

- web and server;
- full Electron that packs the frontend and the backend and works over IPC;
- Electron client that packs only the frontend and works over HTTP with a remote backend.

## Options considered

- **One Electron application with a mode flag.** Rejected: the main processes of the two Electron variants differ completely. One runs the backend, the other only opens a window.

## Decision

- Three build variants made of four applications: `apps/server`, `apps/web`, `apps/desktop` and `apps/desktop-client`.
- Modules do not know the transport. Each application chooses the transport: HTTP or IPC.

## Consequences

- The kernel and the API layer have to be transport-agnostic. See [0004](0004-own-transport-agnostic-api.md) and [0007](0007-runtime-agnostic-kernel.md).
- Full Electron needs native modules such as better-sqlite3 rebuilt for the Electron runtime.
- IPC has to be locked down: context isolation, and a preload script that exposes only the calls the transport needs.

## Reopen if

A build variant is dropped or a new one is needed.
