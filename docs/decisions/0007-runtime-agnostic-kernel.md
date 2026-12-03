# 0007. The kernel runs in any JavaScript runtime

- Status: accepted
- Date: 2026-12-02

## Context

The same kernel code runs on the server, in the browser, and in both Electron processes.

## Options considered

No other options were recorded.

## Decision

- `@metanart/kernel` has no runtime dependencies and uses no Node or DOM APIs.
- The language target is ES2022, supported by Node 24, the Chromium inside Electron and modern browsers.
- The kernel sources compile with only the ES2022 standard library and without Node or DOM types, so any use of those APIs fails to compile.
- The kernel's end-to-end scenario also runs in a real browser.

## Consequences

- Easier: one build of the kernel for every runtime.
- Harder: no Node or browser conveniences inside the kernel; anything runtime-specific belongs to `@metanart/server-kernel` or `@metanart/web-kernel`.

## Reopen if

The target runtimes change, or ES2022 stops being enough.
