---
'@metanart/agent-pipeline': patch
---

Add the develop-issue workflow. It takes `{ issueNumber, specialty }`, reads the issue from the GitHub REST API, writes its title, address, labels and body into `task.md` of the task `issue-<number>`, and runs develop-and-review on it. The server reads `GITHUB_REPOSITORY` (owner/name) and `GITHUB_TOKEN` at startup and fails with `GITHUB_SETTINGS_INVALID` when either is missing or malformed.

Limit the tokens of a reviewer session. A reviewer session over its token limit is stopped, and the workflow fails with `REVIEWER_SESSION_STOPPED`. A reviewer session without a verdict fails it with `REVIEWER_RESULT_MISSING`. Both are recorded in the task journal.
