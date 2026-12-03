# @metanart/eslint-config

## 0.1.0

### Minor Changes

- fd32db4: Fail the lint on an import cycle with `import/no-cycle` in `importConfig`, and let it read TypeScript files through the `import/extensions` setting. A cycle is not reported when it goes through an external module, or when one of its imports is type-only (`import type { … }`, `import { type … }`) or a side-effect import with no specifiers (`import './x.js'`). Add `testOnlyImportsConfig`, which fails the lint when a file under `src/` imports test-only code: a `*.test.ts`, `*.test-d.ts`, `*.test.tsx` or `*.stories.tsx` file, anything under `src/test-runtime/` or anything under `test/`.
