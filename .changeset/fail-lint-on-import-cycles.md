---
'@metanart/eslint-config': minor
---

Fail the lint on an import cycle with `import/no-cycle` in `importConfig`, and let it read TypeScript files through the `import/extensions` setting. Cycles through external modules and cycles made only of type imports are not reported. Add `testOnlyImportsConfig`, which fails the lint when a file under `src/` imports test-only code: a `*.test.ts` or `*.test-d.ts` file, anything under `src/test-runtime/` or anything under `test/`.
