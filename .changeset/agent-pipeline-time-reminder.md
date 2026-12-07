---
'@metanart/agent-pipeline': patch
---

Remind the developer and the reviewer before the time limit of their session, as before the step and token limits. The limits of an agent definition take `reminderReserveMilliseconds`, and the reminder comes at the first step after `maxDurationMilliseconds` minus that reserve. A session gets one reminder, whichever of the three limits it nears first.
