# 0011. TypeScript 7 and Vitest 5 with strict compiler settings

- Status: accepted
- Date: 2026-12-03

## Context

The first story of the kernel set up the language and the test tools.

## Options considered

No versions were compared. The latest versions available at setup were installed: TypeScript 7.0.2, the native compiler, and Vitest 5.1.2.

## Decision

- TypeScript 7. Packages are built with `tsc -b` into `dist` together with declarations. ESM with `module: nodenext`.
- The shared `@metanart/tsconfig` enables `strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- Vitest 5 with v8 coverage and its typecheck mode for type tests.

## Consequences

- Vitest calls the TypeScript compiler for type tests, which Vitest marks as experimental. It was verified at setup that a failing type test fails the run under TypeScript 7.
- The Vitest configuration files themselves are not type-checked.

## Reopen if

Type tests stop failing reliably with a newer compiler, or the native compiler lacks something a package needs.
