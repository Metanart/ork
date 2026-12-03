# 0001. A microkernel that only connects modules

- Status: accepted
- Date: 2026-12-02

## Context

ork is a foundation for modular applications. Business features have to be added as modules without changing the foundation, and the same modules have to run in three build variants.

## Options considered

- **Microservices from the start.** Rejected: they bring deployment, network and data consistency problems that the project does not have yet. See [0002](0002-modular-monolith-first.md).
- No other options were recorded.

## Decision

- The kernel only connects modules and organizes their work: module list resolution, lifecycle, service registry, extension points and events.
- All business logic lives in modules. Even the interface layout is a module, not part of the kernel.
- The shared kernel is `@metanart/kernel`. `@metanart/server-kernel` and `@metanart/web-kernel` build on it and add what exists only in their runtime.
- The microkernel was the owner's proposal.

## Consequences

- Easier: adding a module without touching the kernel or other modules; the kernel stays small.
- Harder: every need of one module from another has to go through contracts, services, events or extension points.
- The kernel must stay free of anything specific to one project.

## Reopen if

Adding modules regularly requires changes to the kernel.
