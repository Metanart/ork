---
'@metanart/agent-pipeline': patch
---

Keep the task folders outside the repository. The home directory of the pipeline is now `<repository>-pipeline/` next to the main repository, and the task folders lie in its `workspace/`, also when the pipeline runs from a git worktree, so linters, tests and editors of the repository never see the files of the agents. `AGENT_PIPELINE_HOME` overrides the home directory with an absolute path; a path inside the repository fails with `HOME_DIRECTORY_INSIDE_REPOSITORY`. The data of Mastra stays in `.data/` of the package.
