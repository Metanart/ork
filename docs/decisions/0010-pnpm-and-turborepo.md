# 0010. A monorepo on pnpm workspaces and Turborepo

- Status: accepted
- Date: 2026-12-03

## Context

ork consists of packages, and later modules and applications, in one repository.

## Options considered

Not recorded.

## Decision

- pnpm workspaces. The owner chose pnpm when the project was created; the reason was not recorded.
- Turborepo runs `build`, `typecheck` and `test` across the packages. It was added on 2026-12-03; the reason was not recorded.

## Consequences

- pnpm's strict `node_modules` layout makes an undeclared dependency fail to resolve, which helps keep package boundaries.
- Packaging Electron applications from a pnpm workspace may need a hoisted `node_modules` layout or a fully bundled main process.

## Reopen if

Not recorded.
