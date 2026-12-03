---
'@metanart/kernel': patch
---

Remove the event handlers of the modules that were not started when a failed start is rolled back, so that events published during the rollback no longer reach them.
