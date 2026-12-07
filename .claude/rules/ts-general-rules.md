# TypeScript General Rules

## Type Safety

- Do not use `any`, including `as any`.
- Use `unknown` when the type is not known. Narrow it before use.

## Public Types

- Add explicit types for public APIs.
- Add explicit return types for exported functions.

## Type vs Interface

- Use `type` by default.
- Use `interface` only when declaration merging is required.

## Naming

- Prefix type names with `T`: `TUser`.
- Prefix interface names with `I`: `IUser`.
- Prefix generic type parameters with `G`: `GItem`.
- Name Zod schemas in camelCase with the `Schema` suffix: `userSchema`.

## Files

- Prefer keeping types and interfaces in separate `.types.ts` files: `user.ts` → `user.types.ts`.
- Keep Zod schemas in separate `.schemas.ts` files: `user.ts` → `user.schemas.ts`.
- Derive types from schemas with `z.infer` and keep them in `.types.ts`. Do not declare a schema's type by hand.

## Unions

- Use discriminated unions with a discriminator field for state machines.
- Use union types for fixed value sets. Do not use `enum`.

## Generics

- Use generics only when needed.

## Inference

- Prefer inference for obvious local values.

## Utility Types

- Prefer built-in utility types. Do not recreate them.

## Assertions

- Use type assertions only when a runtime guarantee exists. `as const` is allowed.

## Code Changes

- Do not weaken types during changes.
- Update related types when data structures change.
