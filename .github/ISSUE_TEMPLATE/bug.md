---
name: Bug
about: Something behaves wrongly; the fix starts with a test that reproduces it
title: ''
labels: kind:bug
---

## What happens

<!-- The observed behavior. -->

## What is expected

<!-- The behavior that should be observed instead. -->

## How to reproduce

<!-- The steps or the input that trigger the failure. -->

1.

## Failing scenario

<!-- The scenario a test can check that fails today and passes after the fix. Fill it in once the cause is known. -->

## Cause

<!-- Where the failure comes from, once it is found. -->

## Environment

<!-- Package versions, runtime, platform, where relevant. -->

## Completion criteria

- [ ] A test reproduces the bug and fails before the fix
- [ ] `pnpm test`, `pnpm typecheck` and `pnpm build` pass
