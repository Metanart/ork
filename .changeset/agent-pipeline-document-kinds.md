---
'@metanart/agent-pipeline': minor
---

Type the documents of agents by the question they answer: `task`, `plan`, `analysis`, `design`, `diagnosis`, `report`, `handover`, `findings` and `reference`, each with its description and, where it has them, its form and its guidance for an unfinished document. A role reads and writes its own kinds, and a preset may narrow them in its profile. A preset whose stop handler requires a document its agent does not write fails with `STOP_HANDLER_DOCUMENT_NOT_WRITTEN`. The `contracts` domain now only formats and checks a form it is given; the review of the reviewer becomes the findings, written to `/session/findings.md`.
