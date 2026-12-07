# JavaScript General Rules

## Variables

- Prefer `const` over `let`.
- Never use `var`.
- Do not reassign function parameters.

## Data Handling

- Avoid mutating input arguments.

## Control Flow

- Prefer early returns over deeply nested conditionals.

## Error Handling

- Do not swallow errors silently.

## Asynchronous Code

- Use `async/await` instead of promise chains where possible.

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
