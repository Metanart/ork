---
name: UI and design system
about: Components, design tokens, styles, Storybook stories and visual regression tests, delivered test-first
title: ''
labels: kind:ui
---

## Goal

<!-- What the user sees or can do after the change, or what the design system gains, and why. -->

## Scope

<!-- The components, tokens or stories affected, and what is left out. -->

## Design

<!-- A link to the design, or a description: layout, states, sizes, themes. The design tokens to use; a new token is named and defined here. -->

## States and variants

<!-- Every state and variant the component has: default, hover, focus, disabled, loading, empty, error, sizes, themes. Each one gets a story. -->

-

## Behavior scenarios

<!-- What the user does and what they observe, through the component's public props and events. A failure is identified by a visible state or an emitted event, not by a message. -->

-

## Accessibility

<!-- The role, the accessible name, keyboard interaction and focus order, contrast. -->

-

## Completion criteria

- [ ] Every behavior scenario is covered by a test written first
- [ ] Every state and variant has a story
- [ ] Every story is covered by a visual regression test, once the project runs them
- [ ] The accessibility requirements are covered by tests
- [ ] The component uses design tokens, not hard-coded values
- [ ] `pnpm test`, `pnpm typecheck` and `pnpm build` pass

## Depends on

<!-- Issues this unit needs, or "None". -->

-
