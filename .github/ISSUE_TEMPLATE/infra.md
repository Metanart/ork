---
name: Infrastructure
about: CI, build, tooling, configuration or dependencies, with no logic of the product
title: ''
labels: kind:infrastructure
---

## Goal

<!-- What changes in the way the project is built, checked or run, and why. -->

## Scope

<!-- The workflows, configuration files, tools or dependencies affected, and what is left as it is. -->

## Constraints

<!-- Versions, platforms, required checks, secrets and permissions involved. -->

## How to verify

<!-- What shows that it works: a workflow run, a command and its output, a failing case that is now rejected. -->

-

## Completion criteria

- [ ] The change contains no logic of the product, or the logic is covered by tests written first
- [ ] The verification above was done
- [ ] `pnpm test`, `pnpm typecheck` and `pnpm build` pass

## Depends on

<!-- Issues this work needs, or "None". -->

-
