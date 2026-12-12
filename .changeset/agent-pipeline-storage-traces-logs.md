---
'@metanart/agent-pipeline': patch
---

Keep the runs, traces and logs of the Mastra instance in the data directory: libSQL for runs and the other domains, DuckDB for traces and for logs from the info level up. Runs, traces, metrics, logs, scores and feedback older than 30 days are pruned when the instance starts.
