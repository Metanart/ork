---
name: Feature
about: New or changed behavior of the public API, delivered test-first
title: ''
labels: kind:feature
---

## Goal

<!-- The goal in a sentence: what changes, for whom, and why. -->

## Scope

<!-- What is in and what is out. For a sub-issue of an epic, only what the epic does not already say. -->

## Constraints

<!-- Decisions and constraints the code has to respect, each with its reason. Write "None" if there are none beyond the epic and the project rules. -->

## Test scenarios

<!-- Observable behavior through the public interface: the situation and the expected result. A failure is identified by an error code or a field, not by a message. -->

-

## Compile-time requirements

<!-- Types that compute a result and compile errors that no other code checks, covered by `*.test-d.ts`. Write "None" if the unit has no such types. -->

-

## Completion criteria

- [ ] Every scenario is covered by a test written first
- [ ] `pnpm test`, `pnpm typecheck` and `pnpm build` pass

## Depends on

<!-- Issues this unit needs, or "None". -->

-
