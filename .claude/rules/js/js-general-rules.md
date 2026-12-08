# JavaScript General Rules

## Variables

- Prefer `const` over `let`.
- Never use `var`.
- Do not reassign function parameters.

## Naming

- Name variables and functions in camelCase.
- Give variables and functions semantic names that say what they hold or do: `activeUsers`, not `list`.
- Do not use single-letter names, including in callbacks, loops and `catch`: `user`, not `u`; `index`, not `i`; `error`, not `e`.
- Name module-level constants with fixed values in UPPER_SNAKE_CASE: `TIMEOUTS`.
- Name classes in PascalCase.
- Start function names with a verb: `createKernel`, `resolveModules`.
- Start boolean names with `is`, `has`, `can` or `should`: `isReady`.
- Do not abbreviate names: `context`, not `ctx`.
- Give one concept one name everywhere. Do not use synonyms for it.
- Do not build names of functions, types, variables, identifiers and similar entities by concatenating strings, with template literals or with template literal types. Write every name in full, so that a search finds it.

## Files

- Name files and folders in kebab-case: `module-logger.ts`.

## Data Handling

- Avoid mutating input arguments.

## Control Flow

- Prefer early returns over deeply nested conditionals.

## Error Handling

- Do not swallow errors silently.

## Asynchronous Code

- Use `async/await` instead of promise chains where possible.
- Do not block the event loop with synchronous I/O or long computations: on the server it stalls every request, in the browser it freezes the UI.

## Frequency Control

- Debounce work that reacts to a burst of events and needs only the last one: search as the user types, input validation, autosave, file watchers.
- Throttle work that reacts to a continuous stream of events: scroll, resize, pointer move, progress updates.
- Keep calls to external APIs within their rate limits.

## Side Effects

- Isolate side effects.
- Utility functions do not modify external state.
- Do not pollute the global scope or rely on implicit globals.

## Resource Management

- The code that opens a resource releases it:
  - file handles
  - streams
  - database connections
  - network sockets
  - event listeners
  - timers

## Module Structure

- Avoid exporting internal helpers unnecessarily.
- Import other modules only through their public entry points.
- Do not introduce circular dependencies.
- Group related logic together.

## Reuse

- Reuse existing abstractions and utilities. Search for them before creating new ones.
- Do not introduce new architectural patterns without clear justification.

## Type Safety

- Avoid relying on implicit type coercion.

## Security

- Do not log sensitive information.

## Code Style

- Follow repository linting and formatting rules.
- Keep code consistent with the existing codebase.
- New code follows these rules. Do not rewrite untouched code only to make it follow these rules.
