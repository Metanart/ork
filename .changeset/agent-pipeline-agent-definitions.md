---
'@metanart/agent-pipeline': patch
---

Build the agents from typed data: a definition per role and specialty with its name, description, Anthropic model and instructions, a matrix of limits per role and specialty, and a builder per role. The model of an agent is checked against the models Anthropic serves, and the specialties are declared once in `shared`.
