# 09 — Reference: Google Scion and Ready-Made Agent Templates

> Where ready-made agents live, what Scion provides for controlling cost and process, and which external template libraries are worth knowing. Snapshot as of December 2026 — Scion is evolving quickly and several features are marked experimental; verify against the current repository before relying on details.

---

## 1. Scion in one paragraph

Scion is an **agent runtime / infrastructure layer**: it runs existing coding agents (Claude Code, Codex, Gemini CLI, etc.) in isolated containers, each with its own session and git branch, and manages their lifecycle, messaging, permissions and metrics. It does **not** ship a declarative pipeline engine; process logic lives either in agent prompts/templates or in external code that drives Scion.

---

## 2. Ready-made agents inside the Scion repository

Agents are **templates**: `templates/<name>/` with `scion-agent.yaml` plus `system-prompt.md` and/or `agents.md`.

| Location                                          | Contents                                                                                                                                                                                                                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `resources/templates/default/`                    | Default template (`scion-agent.yaml`, `system-prompt.md`, `agents.md`, `home/` dotfiles). Embedded copy in `pkg/config/embeds/templates/default/`                                                                                                                        |
| `examples/agent-poker/templates/`                 | `poker-dealer`, `poker-player`, `poker-auditor` — multi-agent Texas Hold'em demo                                                                                                                                                                                         |
| `examples/adk_scion_agent/templates/adk/`         | Coding assistant on Google ADK (`harness-configs/`; Python agent code in the example root)                                                                                                                                                                               |
| `examples/amp/templates/amp/`                     | Sourcegraph Amp coding assistant                                                                                                                                                                                                                                         |
| `examples/orchestration-basics/fan-out-parallel/` | `researcher-prompt.md` — applied to a clone of `default`                                                                                                                                                                                                                 |
| `examples/orchestration-basics/sequence/`         | `work-sequence.md` — sequential orchestration done by an orchestrator agent prompt                                                                                                                                                                                       |
| `harnesses/`                                      | Adapters for CLI agents: `claude`, `codex`, `gemini-cli`, `copilot`, `opencode`, `grok-build`, `hermes`, `antigravity`, `muse-code`, `pi` — each with `config.yaml`, `agent-plugins.yaml`, `provision.py`, `Dockerfile`. Authoring guide: `harnesses/authoring-guide.md` |
| `extras/docs-agent/`                              | Q&A agent over Scion docs on Gemini CLI, deployable to Cloud Run                                                                                                                                                                                                         |
| `resources/platform_skills/team-creation/`        | Skill that generates team templates in `.scion/templates/` from a description of roles and process                                                                                                                                                                       |
| `resources/platform_skills/scion-triggers/`       | Skill for working with triggers                                                                                                                                                                                                                                          |

Importing existing subagents: `scion templates import` understands `.claude/agents/*.md` and `.gemini/agents/*.md`.

---

## 3. Role-based team: scion-frontiers/agent-team

Referenced by the Scion docs as the ready-made role library.

```bash
scion templates import --all https://github.com/scion-frontiers/agent-team/tree/main/templates
scion start coordinator --type coordinator "Describe the task…"
```

### Roles (`templates/`)

| Role                                                       | Responsibility                                                                       |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `coordinator`                                              | Receives the task, sizes it, spawns and supervises agents                            |
| `investigator`                                             | Reproduces the bug / researches the feature, proposes an approach before development |
| `architect`                                                | Design document for medium and large tasks                                           |
| `eng-manager`                                              | Leads developers and reviewers, talks to the human                                   |
| `developer`                                                | Implements features, fixes bugs, writes tests                                        |
| `code-reviewer`, `security-auditor`                        | Independent code and security review                                                 |
| `test-engineer`, `qa-tester`                               | Test suites, fix verification, acceptance and regression testing                     |
| `doc-writer`, `release-notes`, `researcher`, `web-builder` | Supporting roles                                                                     |

### Process (`skills/software-engineering-process/SKILL.md`)

- **Small** (minor bugfix): coordinator → developer + reviewer.
- **Chunky / Large** (feature): coordinator → task owner → investigator, architect, eng-manager → eng-manager runs developers and reviewers.
- Also defines: review-until-convergence cycle, materiality rules, rebase rules, done criteria, brief format (see guideline 08).
- Other shared skills: `code-review`, `backlog-stewardship`, `docs-update`, `agent-state-continuity` (state file in the shared scratchpad that survives restarts), and more.

---

## 4. Scion controls relevant to cost and process

### 4.1 Execution limits (`scion-agent.yaml`, settings, profiles, Hub defaults)

| Field             | Counts                               | Notes                                                                                                                                                                |
| ----------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `max_turns`       | Full reply cycles (agent-end events) | Behavioural autonomy bound                                                                                                                                           |
| `max_model_calls` | Every LLM request                    | Most direct cost lever; also covers harnesses that don't report turn ends. Not supported where the harness emits no model events (e.g. Grok → only turns + duration) |
| `max_duration`    | Wall clock, e.g. `"30m"`, `"2h"`     | With experimental `agent_policy.duration_backstop`, enforced externally (≈2 min grace to finish, ≈10 min startup allowance)                                          |

- On breach → phase `LIMITS_EXCEEDED`, agent stops with a log entry.
- Turn/call counters are kept **inside the container**: a budget guard, not protection against a malicious agent.
- Counters **reset on resume**: each run gets a fresh budget.
- Values: key omitted → inherited (template → project → Hub → broker); `0` / `"0"` → explicitly unlimited; number/duration → limit.
- Experimental `agent_policy.limit_ceilings`: admin ceilings; "unlimited" becomes unavailable.
- Values are passed into the container as environment variables (e.g. `SCION_MAX_TURNS`, `SCION_MAX_DURATION`); the model only knows about them if the prompt tells it to look.
- **No token- or dollar-based limit found** — use a gateway budget (guideline 06).

### 4.2 Related settings

- `resources`: CPU / memory (`requests`, `limits`) and disk — machine protection, ignored in templates (set in settings, profiles or Hub). Docker: fixed 4096-process cap per container.
- `thinking_level` (0–100): reasoning depth → cost per call.
- **Stall detection:** an agent alive but idle beyond a threshold (default 5 min) is marked `stalled` — a signal, not a stop.

### 4.3 Context and session hygiene

- One container, session and git branch per agent → one big history split into several short ones.
- **Shared directory / scratchpad** and **artifacts**: exchange large briefs and reports as files; messages carry references.
- `scion reincarnate`: restart an agent with a clean history and a handover note as its first task — manual compaction.

### 4.4 Usage metering

- Tokens per agent, split into regular and cache reads.
- Visible via `scion look` and the dashboard **Metrics** tab; pricing configuration converts to cost.

### 4.5 Building blocks for code-driven pipelines

| Feature                                     | What it does                                                                                                                                                                                                           |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Script-friendly CLI**                     | `scion start` can wait until the agent is ready and returns meaningful exit codes; `scion message --wait` waits for delivery; `scion conversation watch` lets external scripts/agents wait for a reply without polling |
| **Triggers** (experimental, off by default) | External event (e.g. CI webhook) → actions: send message, create + start agent from template, exec command in container, GitHub comment. Up to 8 ordered actions per event. GitHub variant reacts to PRs, issues, etc. |
| **Schedules**                               | Send a message or exec a command in a container on a schedule, without spending a model turn                                                                                                                           |
| **Lifecycle hooks**                         | Hub calls an external HTTP endpoint on agent phase changes (admin-configured)                                                                                                                                          |
| **Pre-start hooks**                         | Script in the container before the agent starts; failure prevents start                                                                                                                                                |
| **MCP server, A2A bridge**                  | External orchestrators and agents can drive Scion                                                                                                                                                                      |

**Missing:** a declarative pipeline DSL (noted as a gap in the exploratory design doc `.design/multi-agent-explore.md`). Use Mastra, Temporal, CI or a script as the process layer (guideline 04).

---

## 5. External template libraries and methodologies

### Complete processes

| Library                                        | What it offers                                                                                                                                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **feature-dev** (Anthropic Claude Code plugin) | `/feature-dev` — 7-phase feature workflow with agents for codebase exploration, architecture design and quality review                                                                      |
| **code-review** (Anthropic plugin)             | PR review by several specialized agents with confidence-based scoring                                                                                                                       |
| **Superpowers** (obra)                         | Skill-based development process: brainstorming, TDD, systematic debugging, subagent-driven development, code review. Works in Claude Code, Cursor, Codex, OpenCode, Copilot CLI, Gemini CLI |

### Role and orchestrator libraries

| Library                                     | What it offers                                                                                                                                                                                                                                        |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **wshobson/agents**                         | ~84 plugins, ~192 agents, ~156 skills, ~102 commands; 16 orchestrators (full-stack, security, ML, incident response); Agent Teams plugin (parallel multi-dimension review, competing-hypotheses debugging, parallel feature work with file ownership) |
| **VoltAgent/awesome-claude-code-subagents** | 150+ specialist subagents by language/domain; building blocks rather than pipelines                                                                                                                                                                   |

### Methodologies with their own agents

| Methodology         | What it offers                                                                                                                                        |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BMAD Method**     | Agile process with 12+ role agents (PM, architect, developer, UX, scrum master, QA); BMad Loop module builds, verifies and retrospects an entire epic |
| **GitHub Spec Kit** | Spec-driven development: constitution → specify → clarify → plan → tasks → analyze → implement; extensions such as subagent-per-phase                 |
| **Kiro specs**      | requirements (EARS) / bugfix → design → tasks                                                                                                         |

### Fit with Scion

- Closest in spirit to agent-team: **wshobson Agent Teams** and **Superpowers**.
- Subagents from wshobson and VoltAgent import directly via `scion templates import` (`.claude/agents/*.md` format).
- BMAD and Spec Kit are processes — port them as skills (e.g. via `team-creation`) or as the code-level workflow.

---

## Sources

- Google Scion repository: https://github.com/GoogleCloudPlatform/scion (docs under `docs-site/src/content/docs/`, design notes under `.design/`)
- scion-frontiers/agent-team: https://github.com/scion-frontiers/agent-team
- Claude plugins directory (feature-dev, code-review, Superpowers): https://www.claude.com/plugins
- obra/superpowers: https://github.com/obra/superpowers
- wshobson/agents: https://github.com/wshobson/agents
- VoltAgent/awesome-claude-code-subagents: https://github.com/VoltAgent/awesome-claude-code-subagents
- BMAD Method: https://github.com/bmad-code-org/BMAD-METHOD
- GitHub Spec Kit: https://github.github.com/spec-kit/
- Kiro specs: https://kiro.dev/docs/specs/
