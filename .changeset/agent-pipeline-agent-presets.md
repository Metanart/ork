---
'@metanart/agent-pipeline': minor
---

Build agents from presets. A preset describes an agent with its role, model, work access, instructions, settings and limit rules, and `createAgentFromPreset` turns it into a Mastra agent. A preset the runtime cannot apply fails with an `AgentPresetError` that names the reason by its code. The pipeline now holds one generalist developer and one generalist reviewer; the agents by specialty and the develop-and-review and develop-issue workflows are removed until they are rebuilt on presets.
