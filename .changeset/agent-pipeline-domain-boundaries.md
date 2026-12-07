---
'@metanart/agent-pipeline': patch
---

Split the sources into the domains `agents`, `workflows`, `processors`, `workspaces`, `config` and `shared`. A domain gives the others only what its `public-api.ts` exports, and is imported through a path alias such as `@/shared`. The lint fails on an import between domains that skips `public-api.ts`, does not use the alias or goes in a direction the domains do not allow.
