---
'@metanart/agent-pipeline': minor
---

Let agents finish their documents with the tool `finish-document`. The tool checks that the path is a document the agent writes, at `/session/<kind>.md`, that it is not finished already, that the file exists and has text, that it meets the form of its kind and that it has no "Not covered" section, and names every problem by its code so that the agent can fix it and call again. The runtime keeps which documents of a session are finished in the request context, readable with `readFinishedDocumentPaths`, and refuses any write to a finished document with `DOCUMENT_FINISHED`. A preset now selects tools of the pipeline in `toolNames`; workspace tools are still refused there with `UNSUPPORTED_TOOL_NAMES`. The developer and the reviewer finish their report, handover and findings with the tool.
