---
name: Unit tests
about: New unit tests for behavior of one unit that already exists and is not covered
title: ''
labels: kind:unit-tests
---

## Goal

<!-- Which behavior is not covered and why it matters. -->

## Scope

<!-- The unit under test, its package, and what is left out. -->

## Test scenarios

<!-- The existing behavior through the public interface: the situation and the expected result. A failure is identified by an error code or a field, not by a message. -->

-

## Completion criteria

- [ ] Every scenario is covered by a test
- [ ] For every test, a concrete mistake in the implementation that makes it fail is named and checked
- [ ] A test that finds a bug is not bent to pass: the bug gets its own issue
- [ ] The implementation is not changed
- [ ] `pnpm test`, `pnpm typecheck` and `pnpm build` pass

## Depends on

<!-- Issues this work needs, or "None". -->

-
