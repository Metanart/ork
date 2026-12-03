# 0003. Modules are connected at build time, without Module Federation

- Status: accepted
- Date: 2026-12-02

## Context

Modules can be connected at build time or loaded at runtime: from a folder on the server and with Module Federation on the frontend. Projects where Module Federation pays off have many teams that release independently, compose the interface at runtime or accept modules from third parties. In ork the owner writes all modules in one monorepo.

## Options considered

- **Runtime loading from a folder, with Module Federation on the frontend.** Rejected for now. It needs:
  - configuring shared singleton dependencies and keeping their versions in line;
  - distributing types across separately built modules;
  - hosting and versioning module bundles;
  - versioning the kernel SDK and checking compatibility;
  - verifying loaded code, which is especially risky in Electron.

  Debugging across the boundary is also harder. The benefits need many teams or third-party modules.

## Decision

- Modules are workspace packages. An application passes ready module objects to the kernel.
- The kernel does not know where a module came from: it receives modules through a module source, and a static list is only one kind of source. A runtime loader can be added later without changing the kernel or the modules.

## Consequences

- Easier: type safety across modules, a simple build, no infrastructure for module bundles.
- Ruled out for now: installing a module without a new build, third-party modules.

## Reopen if

Third-party modules, or installing modules without releasing the application, become a goal.
