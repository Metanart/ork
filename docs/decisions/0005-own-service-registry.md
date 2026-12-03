# 0005. An own service registry with typed keys

- Status: accepted
- Date: 2026-12-02

## Context

Modules need kernel services and each other's services. Dependencies between modules have to be explicit and checked.

## Options considered

- **A DI container library such as InversifyJS**, as used by Eclipse Theia. Rejected: decorators and more complex code.
- **A ready package for registering modules and resolving their dependencies.** None fit:
  - the maintained ones are tied to their frameworks: Backstage, Fastify and avvio, NestJS;
  - the independent ones are abandoned (c9/architect) or only order start and stop.

## Decision

- An own registry with typed keys. A key belongs to the module whose id prefixes it, or to the kernel.
- A module may use keys of the kernel, its own keys and keys of the modules it directly depends on. Transitive dependencies grant no access. The registry checks this at runtime.
- The API follows the Backstage backend system: typed service references, explicit dependencies, extension points.

## Consequences

- Easier: no decorators or reflection metadata; module boundaries are enforced at runtime, not only at build time.
- Harder: the registry is ours to maintain.
- The first version has no service factories or lifetimes; a service is provided as a ready object.

## Reopen if

Modules need service lifetimes or factories that a simple registry cannot express.
