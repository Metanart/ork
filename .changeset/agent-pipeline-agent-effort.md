---
'@metanart/agent-pipeline': patch
---

Set the model, the effort and the limits of every agent in its definition. A definition names its `effort` (`low`, `medium`, `high`, `xhigh` or `max`), and the agent sends it to Anthropic with every request. The limits of steps and tokens moved from the shared matrix in `agent-limits.ts` into the definition of each agent, so one file holds everything about an agent.
