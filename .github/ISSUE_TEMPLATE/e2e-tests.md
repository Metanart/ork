---
name: Integration and e2e tests
about: New tests for behavior that already exists across several units, packages or modules, or of the whole system in a real runtime
title: ''
labels: kind:e2e-tests
---

## Goal

<!-- Which interaction or user flow is not covered and why it matters. -->

## Scope

<!-- The units, packages or modules that take part, and what is left out. -->

## Runtime

<!-- Where the tests run: Node, a real browser, both. What is real and what is replaced: only external boundaries such as the network, the file system or time. -->

## Test scenarios

<!-- The flow from its entry point to the observable result: the situation, the steps and the expected result. A failure is identified by an error code, a field or a visible state, not by a message. -->

-

## Fixtures

<!-- The test modules, data and setup the scenarios need, and the existing fixtures to reuse. -->

## Completion criteria

- [ ] Every scenario is covered by a test
- [ ] For every test, a concrete mistake in the implementation that makes it fail is named and checked
- [ ] The tests are deterministic: no real waits, no dependence on order or on shared state
- [ ] A test that finds a bug is not bent to pass: the bug gets its own issue
- [ ] The implementation is not changed
- [ ] `pnpm test`, `pnpm typecheck` and `pnpm build` pass

## Depends on

<!-- Issues this work needs, or "None". -->

-
