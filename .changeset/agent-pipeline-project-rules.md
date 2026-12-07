---
'@metanart/agent-pipeline': patch
---

Give the developer and the reviewer the project rules from `.claude/rules` in their instructions. The workflows `develop-and-review` and `develop-issue` take `targetPaths`, the repository paths the task changes. At the start of a round the pipeline reads the rules from the checkout that holds the package and keeps the rules without `paths` and the rules whose `paths` cover a target path. A rule with `paths` that are not a list of strings fails the run with `RULE_FRONT_MATTER_INVALID`, and a missing rules folder with `RULES_DIRECTORY_MISSING`. Outside of a git repository the agents get no project rules.
