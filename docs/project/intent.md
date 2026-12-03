# ork — intent

## Purpose

ork is a template for the owner's own projects: a foundation for a modular Node, TypeScript and React application, together with a process for building it with AI agents. A new project is created as a copy of ork and then grows on its own.

## Goals

The two goals are equal.

1. **A modular foundation.**
   - A microkernel only connects modules and organizes their work; all business logic lives in modules.
   - The same modules run in three build variants:
     - web and server;
     - full Electron, with the backend inside the application over IPC;
     - Electron client, with a remote backend over HTTP.
   - A module can later be moved into a separate service.
   - Runtime module loading stays possible, but is not built.
2. **A reusable agent-driven development process.** Work goes from a specification through tests and code to independent checks, carried out by AI agents. The process is part of the template, like the code.

## Why

Without ork:

- every project sets up the same infrastructure again: monorepo, build, tests, build variants;
- the architecture of projects drifts over time into a coupled monolith;
- AI agents without rules, specifications and checks work unpredictably, and code quality drops;
- it takes too long to reach the first useful feature of a new project.

## Who it is for

Only the owner, for their own projects. The owner writes all modules.

## Non-goals

- Publishing the packages to npm and delivering ork improvements to projects already created from it. Changesets are set up only as a provision in case this changes.
- Third-party modules, their isolation and runtime loading.
- ork as a product. ork has no business features of its own, only the foundation and examples.

## Priorities

1. Simplicity wins over universality. When supporting one more case, such as another build variant or transport, would make the kernel more complex, the case is left out and a project solves it on its own.
2. The strictness of the process depends on the size of the work. The kernel and complex logic get the full cycle of specification, tests first and independent checks. Infrastructure and documentation may go faster with fewer checks.

## Success criteria

- A new project created from ork builds and runs in all three build variants without changes to the kernel.
- A new module is added and works in all three build variants without changes to the kernel or to other modules.
- A unit of work goes from an issue to a ready pull request through agents. The owner only approves the specification and the result.
- A module is moved into a separate service without changes to the code of the modules that use it.

## Constraints

- Node, TypeScript and React.
- Electron for the desktop build variants.
- GitHub for the source code, issues, pull requests and CI.
- The agent tool is not fixed: Claude Code was not named as a given constraint.

## Open questions

- Whether the packages will be published after all, which is what changesets are set up for.
- Whether the kernel API has to stay backward compatible between versions of ork.
- Which build variant comes first and when Postgres is needed.
- What the owner would count as failure.
