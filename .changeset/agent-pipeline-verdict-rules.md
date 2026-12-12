---
'@metanart/agent-pipeline': minor
---

Tie the verdict and the tools of the pipeline to the documents of the agent. `submit-verdict` refuses `request-changes` on findings that say "None" with `REQUEST_CHANGES_WITHOUT_FINDINGS`, so that a disagreement with the work is written as a finding; its description and the reviewer preset say so. `resolveAgentRuntime` rejects a preset that selects a pipeline tool whose document its agent does not write with `PIPELINE_TOOL_DOCUMENT_NOT_WRITTEN` and the details `{ presetId, toolNames }`: `submit-verdict` requires `findings`, `finish-document` none. When `finish-document` finishes a document that an earlier close of the session marked unfinished, it checks the document without the mark and removes the mark from the file; `workspaces` exports `removeUnfinishedDocumentMark`. The stop warning asks an agent to complete the document of a handler at its path and finish it, instead of to write it.
