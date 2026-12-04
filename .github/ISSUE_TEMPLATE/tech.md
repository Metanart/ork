---
name: Technical task
about: Internal work with logic that changes no public behavior, such as performance, internal tooling or a migration, delivered test-first
title: ''
labels: kind:tech
---

## Goal

<!-- The goal in a sentence: what improves and why it is needed. -->

## Scope

<!-- What is in and what is out. -->

## Constraints

<!-- Decisions and constraints the code has to respect, each with its reason. -->

## Test scenarios

<!-- The behavior that proves the work is done, as the situation and the expected result: a measured limit, the output of a tool, the state after a migration. -->

-

## Completion criteria

- [ ] Every scenario is covered by a test written first
- [ ] The public behavior is unchanged: the existing tests pass without changes
- [ ] `pnpm test`, `pnpm typecheck` and `pnpm build` pass

## Depends on

<!-- Issues this unit needs, or "None". -->

-
