---
paths:
  - "packages/**/*.ts"
  - "packages/**/*.tsx"
  - "modules/**/*.ts"
  - "modules/**/*.tsx"
  - "apps/**/*.ts"
  - "apps/**/*.tsx"
---

# TypeScript conventions

## Modules and exports

- Named exports only. No `export default`.
- A package exposes its public API only through the entry points in its `exports` field. Never import another package's internal files.
- Relative imports include the `.js` extension, as `module: nodenext` requires.
- Type-only imports and exports use `import type` and `export type`.

## Language features

- No `enum`, `namespace` or constructor parameter properties. Use string literal unions and `as const` objects instead.
- No `any`. Use `unknown` and narrow it.
- Avoid type assertions (`as`) and non-null assertions (`!`); narrow instead. `as const` is fine.

## Naming

- Type aliases start with the prefix `T`, for example `TModuleId`.
- Interfaces start with the prefix `I`, for example `ILogger`.
- Generic type parameters start with the prefix `G`, for example `GService`.

## Style

- Functions and plain objects. Classes only for `Error` subclasses.
- Immutability: `readonly` in types, and objects returned from a public API are frozen.
- File and directory names in kebab-case.

## Enforced by the compiler

The shared `@ork/tsconfig` enables `strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. Do not disable them in a package; fix the code instead.
