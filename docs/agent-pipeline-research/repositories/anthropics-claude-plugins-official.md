# anthropics/claude-plugins-official

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent read the repositories through the GitHub API on their default branches; nothing was cloned or run. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Source: `anthropics/claude-plugins-official` (branch `main`, `plugins/`). `anthropics/claude-code` now holds only `plugins/README.md`, which points to the first repo. All paths below are under `plugins/`. Nothing was cloned or written.

## 1. Delivery-related plugins and their workflows

- **feature-dev** (`feature-dev/commands/feature-dev.md`): seven phases in one main session.
  - Discovery; 2-3 parallel `code-explorer` agents; clarifying questions; 2-3 parallel `code-architect` agents; implementation by the main session; 3 parallel `code-reviewer` agents; summary.
  - The human is asked in phases 1, 3, 4, 5 and 6: confirm understanding, answer all questions, pick the architecture, approve the start, decide what to fix.
- **code-review** (`code-review/commands/code-review.md`): nine steps, with no agent files (sub-agents are described inline).
  - Haiku gate, Haiku lists the CLAUDE.md paths, Sonnet summarises the PR, 4 parallel reviewers, one validator per issue, filter, terminal output, inline PR comments only with `--comment`.
  - No human gate.
- **pr-review-toolkit** (`pr-review-toolkit/commands/review-pr.md`): picks reviewers by what changed, out of six agents, and aggregates into Critical / Important / Suggestions / Strengths. Sequential by default, parallel on request.
- **code-simplifier** (`code-simplifier/agents/code-simplifier.md`): one agent that refines recently changed code without changing behaviour.
- **code-modernization** (`code-modernization/commands/modernize*.md`): the closest thing to an epic pipeline.
  - A front door writes `INTENT.md`, then preflight, assess, map, extract-rules, review, brief (plan gate), build (uplift / transform / reimagine), independent verify, harden.
  - Its README names six points where a person decides.
- **claude-security** (`claude-security/agents/claude-security.md`, `skills/claude-security/role.md`, `jobs/suggest-patches.md`): a lead orchestrator plus generator, verifier and a fresh adversarial researcher per fix.

## 2. Mapping to the three levels

- **Level 0 (epic):** nothing for software features. Nearest patterns are `code-modernization/commands/modernize.md` (intent written once), `modernize-brief.md` (phased plan approved before any build) and `modernize-status.md` (progress and next command).
- **Level 1 (task manager):** `feature-dev/commands/feature-dev.md`, and `claude-security/skills/claude-security/role.md` for a lead that works unattended.
- **Level 2 (roles):** the feature-dev agents, the six pr-review-toolkit agents, code-simplifier, the eight code-modernization agents, and claude-security's `patch-generator` / `patch-verifier`.
- **Missing:** an epic supervisor, a task-spec writer, coder and tester role agents in feature-dev (the main session codes and no phase writes tests), TDD, any issue / branch / PR / merge lifecycle, and any delivery-level policy.

## 3. Scaling by task size

- feature-dev has no light path. Its README ("When to Use This Plugin") tells the human not to use it for one-line fixes, trivial or well-defined tasks, or hotfixes. The human decides, not the agent.
- code-review step 1: a Haiku agent stops the review for closed, draft, trivial, automated or already-reviewed PRs.
- review-pr step 4: reviewers are chosen by diff content (tests, comments, error handling, types).
- code-modernization: version uplifts skip rule extraction; `extract-rules` offers Standard or Thorough depth with an agent count the user approves.

## 4. Decision rights

- feature-dev escalates nearly everything. Phase 3 even requires explicit confirmation when the user says to use the agent's judgement. This is the opposite of the target design.
- `feature-dev/agents/code-architect.md` (Core Process 2, Output Guidance): the role agent commits to one approach instead of listing options.
- `claude-security/agents/claude-security.md` (second paragraph) has the best rule found: ask only at the very start, while the user is present and the answer changes what runs; "past that, decide and proceed", noting the assumption.
- `role.md` section "Users go unattended": batch all questions early; after a timeout, continue on best guesses. Cost confirmations are the fixed exception.
- code-modernization: the plan, accepted differences and the sign-off always belong to a person, and the agent never ticks them (`modernize-brief.md`, `modernize-verify.md`).

## 5. Review

- **feature-dev:** 3 reviewers with different focuses (simplicity, bugs, conventions). Each scores 0-100 and reports only 80 and above. One round, then the user decides.
- **code-review:** 4 reviewers (2 Sonnet for CLAUDE.md compliance, 2 Opus for bugs), each given the PR title and description.
  - One bug reviewer sees the diff only.
  - Each issue then goes to a separate validator (Opus for bugs, Sonnet for rule violations); unvalidated issues are dropped.
  - Explicit drop list: pre-existing issues, linter-catchable issues, pedantic nits, general quality or coverage concerns unless CLAUDE.md requires them, style, and issues that depend on inputs.
  - One comment per unique issue. No fix loop.
  - `code-review/README.md` still describes 0-100 scoring with an 80 threshold, which the command no longer contains.
- **pr-review-toolkit:** `code-reviewer` uses 0-100 with a cut-off at 80 (90-100 critical); `pr-test-analyzer` rates gaps 1-10 (8-10 must add); `type-design-analyzer` gives four 1-10 ratings; `silent-failure-hunter` uses CRITICAL / HIGH / MEDIUM. Re-run is advised with no limit.
- **claude-security `suggest-patches.md` step 4:** one verifier plus one fresh researcher per fix, exactly one revision round; a second objection declines the unit. The verifier defaults to reject and must state three claims as CONFIDENT / NOT_CONFIDENT / UNSURE with one line of evidence each.

## 6. Handoffs

- feature-dev: agents return a list of 5-10 key files, which the main session then reads itself. State lives in the conversation and the todo list, with no files.
- code-modernization: file artifacts under `analysis/<system>/` (`INTENT.md`, the brief, notes) that later commands read so nothing is asked twice. Each command ends with the exact next command, and verify is meant for a fresh session.
- claude-security: labelled dispatch blocks (`FINDING`, `WORKSPACE`, `OBJECTIONS`) and structured verdicts; the verifier derives the diff itself and does not trust prose.

## 7. Cost controls

| Plugin             | Agent                                                                           | Model                                               | Tools                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| feature-dev        | code-explorer, code-architect, code-reviewer                                    | sonnet                                              | Glob, Grep, LS, Read, NotebookRead, WebFetch, TodoWrite, WebSearch, KillShell, BashOutput (read-only) |
| pr-review-toolkit  | code-reviewer, code-simplifier                                                  | opus                                                | none listed (all)                                                                                     |
| pr-review-toolkit  | comment-analyzer, pr-test-analyzer, silent-failure-hunter, type-design-analyzer | inherit                                             | none listed (all)                                                                                     |
| code-simplifier    | code-simplifier                                                                 | opus                                                | none listed (all)                                                                                     |
| code-review        | inline sub-agents                                                               | haiku / sonnet / opus by step                       | command limited to `gh` subcommands and the inline-comment tool                                       |
| plugin-dev         | agent-creator                                                                   | sonnet                                              | Write, Read                                                                                           |
| plugin-dev         | plugin-validator                                                                | inherit                                             | Read, Grep, Glob, Bash                                                                                |
| plugin-dev         | skill-reviewer                                                                  | inherit                                             | Read, Grep, Glob                                                                                      |
| agent-sdk-dev      | agent-sdk-verifier-ts, agent-sdk-verifier-py                                    | sonnet                                              | none listed (all)                                                                                     |
| code-modernization | 8 agents                                                                        | no model field                                      | Read, Glob, Grep, Bash; writers add Write, Edit                                                       |
| claude-security    | most agents                                                                     | inherit, plus an `effort` field (xhigh down to low) | scoped lists, e.g. `Agent(claude-security:explore)`                                                   |
| claude-security    | explore, scan-loader                                                            | sonnet                                              | Read-centred lists; `omitClaudeMd: true`                                                              |

- Parallelism: feature-dev fans out 2-3, 2-3 and 3 agents; code-review 4 plus validators; claude-security patches four findings per wave.
- Context rules: code-review tells every sub-agent not to make exploratory tool calls and passes CLAUDE.md paths, not contents.
- Budgets: `modernize-extract-rules.md` shows a token estimate and stops at the approved agent count. math-proof agents set `maxTurns`.

## 8. Vendor rules for writing agents and skills

From `plugin-dev/skills/agent-development/SKILL.md`, its `references/`, `plugin-dev/skills/skill-development/SKILL.md` and `skill-creator/skills/skill-creator/SKILL.md`:

1. The description is the trigger: start with when to use it, name 2-4 scenarios in prose (proactive and on-request), and say when not to use it.
2. Put worked scenarios in a "When to invoke" body section, not in the frontmatter (older agents still embed `<example>` blocks).
3. Model: `inherit` unless there is a specific need.
4. Tools: least privilege; read-only analysis gets Read, Grep, Glob.
5. Body in second person: role, responsibilities, numbered process, quality standards, output format, edge cases.
6. Length: 500-3,000 characters is best, 10,000 at most. Skills: body under 500 lines, with detail moved to `references/`.
7. skill-creator: explain why instead of using capital-letter MUSTs, keep the prompt lean, read transcripts for wasted work, and make descriptions slightly pushy because skills under-trigger.
8. Test triggering and behaviour with real prompts against a baseline.

## 9. Files most worth reading

Base URL: `https://github.com/anthropics/claude-plugins-official/blob/main/plugins/`

| Path                                                                                                                                                                                                       | Lines | Last changed | Why                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------------ | -------------------------------------------------------------------- |
| [`feature-dev/commands/feature-dev.md`](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/feature-dev/commands/feature-dev.md)                                                       | 125   | 2025-11-20   | Level-1 skeleton; also shows the over-escalation to avoid            |
| [`code-review/commands/code-review.md`](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/code-review/commands/code-review.md)                                                       | 110   | 2026-10-26   | Model tiering, validators, drop list                                 |
| [`feature-dev/agents/code-reviewer.md`](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/feature-dev/agents/code-reviewer.md)                                                       | 46    | 2025-11-20   | Compact reviewer with the confidence rubric                          |
| [`claude-security/skills/claude-security/role.md`](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/claude-security/skills/claude-security/role.md)                                 | 98    | 2026-11-24   | Unattended-lead protocol and question batching                       |
| [`claude-security/skills/claude-security/jobs/suggest-patches.md`](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/claude-security/skills/claude-security/jobs/suggest-patches.md) | 136   | 2026-11-24   | Generator / verifier loop with a single revision round               |
| [`claude-security/agents/patch-verifier.md`](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/claude-security/agents/patch-verifier.md)                                             | 60    | 2026-11-24   | Evidence-based verdict format                                        |
| [`code-modernization/commands/modernize-brief.md`](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/code-modernization/commands/modernize-brief.md)                                 | 135   | 2026-11-20   | Plan artifact and approval gate; pair with `modernize.md` (68 lines) |
| [`plugin-dev/skills/agent-development/SKILL.md`](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/plugin-dev/skills/agent-development/SKILL.md)                                     | 401   | 2026-04-28   | Agent definition rules                                               |

Also useful: `skill-creator/skills/skill-creator/SKILL.md` (485 lines, 2026-04-23). The 2025-11-20 dates are probably the day the files were imported into this repo.

## 10. Weak points and misfits

- feature-dev asks the human at five of seven phases, has no size switch, runs a fixed 8-9 sub-agents per feature, and has no tests or spec artifact.
- Review prompts are tuned for precision on a PR diff, not for checking against a specification or TDD discipline.
- No fix-and-re-review loop with a limit exists outside claude-security.
- Style is inconsistent across generations: pr-review-toolkit omits tools and pins Opus, against plugin-dev's own advice.
- The code-review README has drifted from its command.
- The 2026 plugins (claude-security, code-modernization) are long, heavily prescriptive and tied to helper scripts and the Workflow tool, so their patterns transfer but their text does not.
- The standalone `code-simplifier` hard-codes JS/React conventions.
