---
'@metanart/agent-pipeline': patch
---

Find the local data and workspace directories by walking up from the directory of the config module instead of the working directory, so that the pipeline and its tests find them from any working directory, the root of the repository included.
