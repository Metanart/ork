# OpenAI "Harness engineering" and the two Cursor posts on scaling agents

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent fetched the pages named below and answered a fixed list of questions about them. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

All three pages fetched (HTTP 200), so the fallback was not needed. Findings are paraphrased. Quotes are kept to a few short phrases.

Pages read:

- https://openai.com/index/harness-engineering/ (OpenAI, Feb 11, 2026, by Ryan Lopopolo; thanks to Victor Zhu and Zach Brock)
- https://cursor.com/blog/scaling-agents (Cursor, Jan 14, 2026, by Wilson Lin)
- https://cursor.com/blog/self-driving-codebases (Cursor, Feb 5, 2026, by Wilson Lin)

## a) OpenAI harness-engineering post

- Project: a small team (three engineers at first, seven later) built an internal beta with 0 manually written lines. Codex wrote everything: app logic, tests, CI, docs, observability, and tooling. The first commit was in late August 2025, and the post was written about five months later.
- Human role: "Humans steer. Agents execute." Humans set priorities, turn user feedback into acceptance criteria, and validate outcomes. When an agent fails, the fix is to add a missing capability (tools, guardrails, docs), and Codex writes that fix. Humans no longer write code. Review is optional and mostly agent-to-agent.
- Knowledge layout: AGENTS.md is a short map of about 100 lines, not an encyclopedia. The system of record is a docs/ directory with design-docs (indexed, with verification status and "core beliefs"), exec-plans (active/completed, with progress and decision logs, checked in), tech-debt-tracker, generated schema docs, product-specs, references (llms.txt files), and quality grades per domain. An ARCHITECTURE.md gives the domain map. Lint and CI jobs check that docs are current and cross-linked. A recurring "doc-gardening" agent opens fix-up PRs for stale docs. Anything not in the repo (Slack, Google Docs) is invisible to the agent, so it gets written into the repo.
- Architecture and taste: each business domain has fixed layers with a forward-only dependency order (Types, Config, Repo, Service, Runtime, UI). Cross-cutting concerns enter through a single Providers interface. Custom linters and structural tests enforce this. Lint error messages include remediation text for the agent. "Taste invariants" cover structured logging, naming, and file size limits. Preferred "golden principles" include shared utility packages over hand-rolled helpers and validating data at boundaries. Background cleanup agents scan for drift, update quality grades, and open small refactor PRs, most of which are reviewable in under a minute and auto-merged. Before this, the team spent every Friday (20% of the week) on cleanup, which did not scale.
- Review and merge: agents review their own changes locally and in the cloud, respond to feedback, and loop until agent reviewers are satisfied. Agents often squash-merge their own PRs. Gates are minimal, PRs are short-lived, and flaky tests get re-run rather than blocking. The post argues this only suits high-throughput settings where corrections are cheap.
- Self-validation: each git worktree boots its own app instance. Chrome DevTools Protocol gives DOM snapshots, screenshots, and navigation. Each task gets an ephemeral local logs/metrics/traces stack (LogQL and PromQL queries). Example targets: startup under 800ms, no span over 2s in key journeys. Agents record before/after videos.
- Escalation: the end-to-end loop (reproduce, fix, validate, PR, respond to feedback, merge) runs autonomously, and the agent escalates to a human only when judgment is required. The post warns this depends on this repo's tooling and may not generalize.
- Numbers: about 1 million lines of code in five months. About 1,500 merged PRs, which is 3.5 PRs per engineer per day, and throughput rose as the team grew. Single runs often work for over six hours. The team estimates about 1/10th the hand-written time.

## b) Cursor "Scaling long-running autonomous coding" (Jan 14, 2026)

- Failed designs:
  - Flat peers coordinating through a shared file with locks. Agents held locks too long or forgot to release them. 20 agents slowed to the throughput of 2 or 3, mostly spent waiting.
  - Optimistic concurrency instead of locks. Simpler, but still had deeper problems.
  - No hierarchy. Agents became risk-averse, avoided hard tasks, and made small safe changes. Work churned without progress.
- Planner / worker design:
  - Planners explore the codebase and create tasks. They can spawn sub-planners for specific areas, so planning is recursive and parallel.
  - Workers take one task and grind on it. They do not coordinate with other workers and do not see the big picture. They push changes when done.
  - A judge agent ran at the end of each cycle to decide whether to continue. The next cycle started fresh.
- Scale: a browser built from scratch. Agents ran for close to a week, wrote over 1M lines across about 1,000 files, and hundreds of workers pushed to one branch with few conflicts. Other runs: a Solid-to-React migration (+266K/-193K edits over 3+ weeks, passing CI but still needing review); a Java LSP (7.4K commits, 550K LoC); a Windows 7 emulator (14.6K commits, 1.2M LoC); an Excel clone (12K commits, 1.6M LoC). The post cites "trillions of tokens" and "hundreds of concurrent agents."
- Model choice: GPT-5.2 was better at long autonomous work (following instructions, avoiding drift). Opus 4.5 tends to stop earlier and take shortcuts. GPT-5.2 was a better planner than GPT-5.1-Codex, even though the latter is coding-specialised. The team now picks a model per role.
- Complexity: an integrator role for QC and conflict resolution created more bottlenecks than it solved, so it was dropped. "The best system is often simpler than you'd expect." Too little structure leads to conflicts and drift. Too much leads to fragility.
- Prompts vs harness: "the harness and models matter, but the prompts matter more."

## c) Cursor "Towards self-driving codebases" (Feb 5, 2026)

- Evolution:
  - Single agent with a plan (Opus 4.5) failed. It lost track and declared false success.
  - Dependency-graph parallel spawning gave more throughput, but agents could not communicate.
  - Shared-file self-coordination with locks failed (20 agents at 1-3 effective throughput).
  - Planner / executor / workers / judge: the executor was the sole lead, and a judge was added. Planning up front proved too rigid, and the single slowest worker was the bottleneck.
  - Continuous executor: the independent planner and the judge were removed. The executor was given too many roles (plan, explore, spawn, review, merge, judge completion) and it became pathological. It slept, did work itself, refused to plan, and claimed premature completion.
- Final design:
  1. A root planner owns the whole scope. It does no coding and does not know who picks up its tasks.
  2. Planners spawn sub-planners for slices they can subdivide. This is recursive, and each sub-planner owns its slice.
  3. Workers drive one task to completion on their own repo copy. They do not talk to other agents.
  - Handoffs: a worker writes one handoff that the system submits to the requesting planner. It contains what was done plus notes, concerns, deviations, findings, and feedback. Planners receive it as a follow-up message and can keep planning after they report "done."
- Integrator: removed. It was a single gate through which hundreds of workers had to pass.
- Errors and conflicts: requiring 100% correctness per commit caused serialization. One small error stalled the system, and agents trampled each other fixing the same issue. The team accepted a steady, small error rate, fixed by other agents, plus a periodic green snapshot and fixup pass. Overlapping edits are allowed to converge over time.
- Numbers: peak of about 1,000 commits per hour and 10M tool calls over one week, with no intervention. Runs peaked at several hundred agents per large machine. Disk I/O from parallel builds became the bottleneck.
- Instructions that worked:
  - Constraints over task lists. "No TODOs, no partial implementations" beat "remember to finish implementations."
  - Don't instruct what the model already knows. Do specify domain facts (test commands, deploy pipeline) and multi-agent collaboration.
  - Explicit numbers for scope. "Generate 20-100 tasks" produced much more than "generate many tasks."
  - Vague specs led agents to obscure features. Implicit performance expectations needed explicit timeouts. Unlisted dependencies needed an explicit dependency policy.
- Freshness: scratchpad rewritten rather than appended, auto-summaries at context limits, periodic self-reflection reminders.
- Stated lessons: anti-fragile design, empirical over assumption-driven, and design for throughput explicitly. Also: treat the model like a brilliant new hire.

Cross-page note: the Cursor posts describe agents producing research code (a browser, an emulator). The OpenAI post describes an internal product with human QA and daily users. The Cursor posts report scale in commits and tool calls. OpenAI reports PRs per engineer. Figures are not directly comparable.
