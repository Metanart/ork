---
'@metanart/agent-pipeline': patch
---

Give every task its own folder. The develop-and-review workflow takes a `taskId` and keeps the task in `workspace/<taskId>/`: `task.md`, a journal of the sessions in `journal.jsonl`, a folder per agent session under `sessions/`, and the work in `work/`. An agent sees the task read only under `/task`, writes its own files under `/session`, and reads or writes the work under `/work` by its role. Agents pass reports, reviews and handovers to each other as files in their session folders, and the prompts carry only their paths. The workflow checks that a session wrote the file its status promises and fails with `CONTRACT_FILE_MISSING` otherwise. A later run of the same task continues in the same folder, and nothing in it is deleted.
