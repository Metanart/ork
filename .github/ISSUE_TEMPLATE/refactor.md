---
name: Refactoring
about: A change of structure that keeps the behavior as it is
title: ''
labels: kind:refactor
---

## Goal

<!-- What is wrong with the current structure and what it should become. -->

## Scope

<!-- The code that is restructured, and what is left as it is. -->

## Target structure

<!-- The shape after the change: boundaries, units, names. Only what is decided; the rest is up to whoever does it. -->

## Preserved behavior

<!-- The tests that pin the behavior which must not change. If the behavior is not covered yet, name the scenarios to cover first, before the structure changes. -->

-

## Completion criteria

- [ ] Missing coverage of the preserved behavior is added before the structure changes
- [ ] The existing tests pass without changes to what they check
- [ ] The public API is unchanged, or every change is listed in this issue
- [ ] `pnpm test`, `pnpm typecheck` and `pnpm build` pass

## Depends on

<!-- Issues this work needs, or "None". -->

-
