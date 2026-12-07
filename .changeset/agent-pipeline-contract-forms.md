---
'@metanart/agent-pipeline': patch
---

Give the report, the handover and the review a fixed form. The new `contracts` domain describes each file: its name, its sections and a limit of 8000 characters. The roles put the forms into the instructions of the agents. After a session the workflow checks the file and fails with `CONTRACT_FILE_INVALID` when a section is missing, a section is empty or repeats its guidance, or the file is over its limit. The review holds only the findings; the verdict stays in the result of the reviewer.
