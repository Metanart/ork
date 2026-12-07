# github/spec-kit and Fission-AI/OpenSpec

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent read the repositories through the GitHub API on their default branches; nothing was cloned or run. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Read-only review through `gh api`; nothing cloned, installed or written. Both repositories are on `main` and active (spec-kit last push 2026-12-04, about 154k stars; OpenSpec 2026-12-05, about 76k stars). Dates are last-commit dates from the API.

Not read in full: spec-kit `extensions/assess` and `extensions/bug` command prompts (READMEs only); OpenSpec `continue`, `ff`, `new`, `archive`, `sync` skills, and the last third of `explore`.

## 1. github/spec-kit

**1. Workflow end to end** (prompts in `templates/commands/`, artifacts in `specs/<NNN-short-name>/`)

- `constitution.md` writes `.specify/memory/constitution.md`: project principles, semver-versioned, read by every later command.
- `specify.md` writes `spec.md` and `checklists/requirements.md` (a self-check of the spec).
- `clarify.md` (optional) asks questions and writes the answers into a `## Clarifications` section and the affected sections of the spec.
- `plan.md` writes `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`.
- `tasks.md` writes `tasks.md`.
- `analyze.md` is a read-only consistency report, no file.
- `checklist.md` writes `checklists/<domain>.md`, described as "unit tests for requirements writing".
- `implement.md` executes the tasks and ticks the boxes.
- `converge.md` compares code to spec, plan and tasks, then appends a `## Phase N: Convergence` task section.
- `workflows/speckit/workflow.yml` chains specify, gate, plan, gate, tasks, implement.

**2. Mapping to the three levels**

- Level 0: partial. One feature per `specify` run. Its prioritised user stories (P1, P2...), each "independently testable", are the closest thing to an epic's units. `extensions/assess` adds a discovery funnel (intake, research, define, shape, decide: go / needs-clarification / kill). `extensions/github/commands/speckit.github.taskstoissues.md` turns each task into one GitHub issue with deduplication.
- Level 1: specify, clarify, plan and tasks fit a single unit, but a spec-kit task is a file-level step, smaller than a unit of work.
- Missing: delivery supervision, role agents (implement is one agent doing everything), code review, any PR or merge logic, epic status tracking.

**3. Scaling by task size**

- No automatic sizing; the user chooses.
- `presets/lean/` replaces the five core commands with 19-23 line prompts and no templates.
- `extensions/bug` is a separate three-step path (assess, fix, test) with one gate.
- Clarify, analyze and checklist are optional.

**4. Decision rights and questions**

- Specify: guess from context and record in Assumptions. At most 3 `[NEEDS CLARIFICATION]` markers, only when the choice changes scope or UX, has several readings and has no reasonable default. Priority is "scope > security/privacy > user experience > technical details". It lists defaults not to ask about (retention, performance targets, error handling, auth method).
- Clarify: at most 5 questions, one at a time, each multiple-choice or five words or fewer, each with a recommended option the user accepts with "yes". Ranked by impact times uncertainty. Leftovers are reported as Deferred.
- Plan: technical unknowns are resolved by agent research into `research.md` (decision, rationale, alternatives), not by asking.
- Human approval: the two workflow gates (after spec, after plan; reject aborts), unchecked checklists before implement, and any remediation after analyze.

**5. Task cutting and ordering**

- Format: `- [ ] T001 [P] [US1] description with file path`.
- Phases: Setup, Foundational (blocks all stories), one phase per user story in priority order, Polish.
- `[P]` means different files and no pending dependency.
- Within a story: tests, models, services, endpoints, integration.
- Tests are optional, generated only if the spec or user asks for TDD, then written first and must fail.
- Each story phase has a goal, an independent test and a checkpoint.

**6. Checks**

- Specify validates itself against the checklist, at most 3 iterations.
- Analyze runs six passes (duplication, ambiguity, underspecification, constitution, coverage gaps, inconsistency), severities CRITICAL to LOW, a requirement-to-task coverage table, a cap of 50 findings, and never edits.
- Converge treats "completion claims are not evidence" and classifies gaps as missing, partial, contradicts or unrequested.
- No code-review step and no limit on rounds.

**7. Artifact sections**

- `spec-template.md`: User Scenarios & Testing (stories with priority, why, independent test, Given/When/Then), Edge Cases, Requirements (FR-###, Key Entities), Success Criteria (SC-###), Assumptions.
- `plan-template.md`: Summary, Technical Context, Constitution Check, Project Structure, Complexity Tracking.
- `tasks-template.md`: Format, Path Conventions, the phases, Dependencies & Execution Order, Parallel Example, Implementation Strategy, Notes.

**8. Evidence of quality**

- About 400 files under `tests/`, mostly for the CLI.
- Prompt tests (`tests/test_clarify_stage_gate.py`, `tests/test_tasks_template_constraints.py`, `tests/test_converge_template_scaffold.py`) only assert that phrases are present; they state they do not run an LLM.
- No evals found.
- Command prompts changed 2026-09 to 2026-11; spec and tasks templates 2026-05-12, plan template 2026-07-10.

**9. Files most worth reading**

| File                                                                                                             | Lines | Changed    | Why                                                            |
| ---------------------------------------------------------------------------------------------------------------- | ----- | ---------- | -------------------------------------------------------------- |
| [specify.md](https://github.com/github/spec-kit/blob/main/templates/commands/specify.md)                         | 349   | 2026-10-29 | The cap of 3, the no-ask defaults, the priority order          |
| [clarify.md](https://github.com/github/spec-kit/blob/main/templates/commands/clarify.md)                         | 291   | 2026-09-15 | Capped questions with a recommended answer; ambiguity taxonomy |
| [tasks.md](https://github.com/github/spec-kit/blob/main/templates/commands/tasks.md)                             | 224   | 2026-11-17 | Task format and story-based slicing                            |
| [analyze.md](https://github.com/github/spec-kit/blob/main/templates/commands/analyze.md)                         | 275   | 2026-11-17 | One bounded, read-only consistency pass                        |
| [converge.md](https://github.com/github/spec-kit/blob/main/templates/commands/converge.md)                       | 279   | 2026-09-18 | Post-build gap check that yields tasks, not review rounds      |
| [lean speckit.specify.md](https://github.com/github/spec-kit/blob/main/presets/lean/commands/speckit.specify.md) | 23    | 2026-04-10 | How small the light path can be (with its siblings)            |

**10. Weak points**

- Roughly 80-90 lines of each command are repeated extension-hook boilerplate; `plan.md` is about half boilerplate.
- The full path writes 7 or more files per feature.
- Templates assume greenfield web apps (models, services, endpoints).
- Success criteria must be technology-agnostic, which is awkward for a library API.
- Tests are optional by default, which conflicts with strict TDD.
- Task IDs and `[P]` markers assume one implementer; there is no per-task handoff.
- `implement.md` carries a long ignore-file table unrelated to delivery.

## 2. Fission-AI/OpenSpec

**1. Workflow end to end** (skills in `skills/openspec-*/SKILL.md`, generated from `src/core/templates/workflows/*.ts`; method in `schemas/spec-driven/schema.yaml`)

- `explore` (optional) is conversation only.
- `propose` creates `openspec/changes/<name>/` with `proposal.md`, `specs/<capability>/spec.md` (deltas), `design.md` (conditional) and `tasks.md`.
- The human reviews the plan.
- `apply` works through the tasks and ticks them.
- `verify` (optional) reports on code versus artifacts.
- `sync` / `archive` merge the deltas into the living `openspec/specs/` and move the change to `changes/archive/`.
- `update` revises a plan.
- The `openspec` CLI supplies status, per-artifact instructions and `validate` as JSON; the skills depend on it.

**2. Mapping to the three levels**

- Level 1: strong. One change is one unit of work, with a compact plan and a living spec that accumulates across changes.
- Level 0: nothing shipped. `openspec/work/README.md` is an in-repo experiment (goal, roadmap, slice with spec/plan/result) that says it has no first-class CLI support. `openspec/work/simplify-context-and-workspace-model/runbook.md` is a real contract for an autonomous roadmap run: re-read the roadmap every turn, treat locked decisions as closed, never wait for the user, bounded turns. `openspec/initiatives/` is marked historical.
- Missing: role agents, delegation, delivery supervision, PR or merge logic.

**3. Scaling by task size**

- `design.md` is written only if the change is cross-cutting, adds a dependency or data-model change, has security, performance or migration complexity, or has ambiguity.
- `skip_specs: true` in the change's `.openspec.yaml` covers pure refactor, tooling and docs.
- The `core` profile has 6 commands; the expanded profile adds new, continue, ff, verify.
- Custom schemas can define a different artifact set.
- No size classifier; every change still gets a proposal and tasks.

**4. Decision rights and questions**

- Propose asks only when ambiguity would "materially affect scope, externally observable behavior, compatibility, or acceptance criteria"; otherwise it assumes and records. No numeric cap.
- Design's Open Questions holds only deferrable unknowns; anything that would change specs, approach or task breakdown must be resolved with the user first, and `tasks` re-checks this.
- Explore: check the code before asking, one question at a time with a recommendation, "Silence is not acceptance".
- Propose authorises planning only; apply needs a new user request.
- Apply pauses on an unclear task, a design issue, or scope beyond the spec ("do not absorb it silently").
- Update confirms every edit with the user.

**5. Task cutting and ordering**

- Numbered groups with `- [ ] X.Y` checkboxes, in dependency order, "small enough to complete in one session".
- Each task states how its completion is verified.
- Each group lands its own tests and docs; a final testing group is forbidden because failures cascade back.
- No parallel markers and no IDs linking tasks to requirements.

**6. Checks**

- `openspec validate` is deterministic: it rejects a change with no deltas, checks scenario format and a 500-character requirement limit, and has `--strict`.
- `verify` covers Completeness, Correctness and Coherence with CRITICAL / WARNING / SUGGESTION, is advisory, prefers the lower severity when unsure, and reports "Not verified" rather than a pass.
- No analyze-style check of spec against tasks before coding; `update` does a coherence pass on request.
- No review rounds or limits defined.

**7. Artifact sections** (`schemas/spec-driven/templates/`)

- Proposal: Why, What Changes, Capabilities (New / Modified), Impact.
- Spec delta: Purpose (new capability only), ADDED / MODIFIED / REMOVED / RENAMED Requirements, each `### Requirement:` with SHALL/MUST and at least one `#### Scenario:` in WHEN/THEN.
- Design: Context, Goals / Non-Goals, Decisions, Risks / Trade-offs, plus Migration Plan and Open Questions from the instruction.
- Tasks: numbered groups, optional `## Workflow follow-up`.

**8. Evidence of quality**

- 255 `*.test.ts` files.
- Prompt tests in `test/core/templates/` are regression assertions tied to issue numbers (for example #788, #1260), plus parity tests between templates and generated skills.
- No LLM evals found.
- Schema changed 2026-10-30; skills 2026-11-29 to 2026-12-01.

**9. Files most worth reading**

| File                                                                                                                         | Lines | Changed    | Why                                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------- | ----- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml)                              | 273   | 2026-10-30 | The whole planning method: artifact graph, per-artifact rules, task rules                                                                           |
| [openspec-propose](https://github.com/Fission-AI/OpenSpec/blob/main/skills/openspec-propose/SKILL.md)                        | 183   | 2026-12-01 | One-shot planning, planning boundary, material-ambiguity rule                                                                                       |
| [openspec-apply-change](https://github.com/Fission-AI/OpenSpec/blob/main/skills/openspec-apply-change/SKILL.md)              | 215   | 2026-11-29 | Pause conditions and the scope-drift rule                                                                                                           |
| [openspec-verify-change](https://github.com/Fission-AI/OpenSpec/blob/main/skills/openspec-verify-change/SKILL.md)            | 222   | 2026-11-29 | Single advisory verification with honest "Not verified"                                                                                             |
| [openspec-explore](https://github.com/Fission-AI/OpenSpec/blob/main/skills/openspec-explore/SKILL.md)                        | 364   | 2026-12-01 | The "Planning a Change" section on question discipline                                                                                              |
| [runbook.md](https://github.com/Fission-AI/OpenSpec/blob/main/openspec/work/simplify-context-and-workspace-model/runbook.md) | 256   | 2026-06-23 | The only epic-supervision material; read with [work/README.md](https://github.com/Fission-AI/OpenSpec/blob/main/openspec/work/README.md) (87 lines) |

Also useful for the human side: [docs/reviewing-changes.md](https://github.com/Fission-AI/OpenSpec/blob/main/docs/reviewing-changes.md) (143 lines, 2026-07-03), a reading order for plan review that lets the reviewer stop early.

**10. Weak points**

- Every skill repeats several long paragraphs on store selection and project checks.
- `verify` spends much of its length on REMOVED / RENAMED edge cases.
- The skills are unusable without the CLI; the reusable text is in `schema.yaml`.
- `update` confirms every single edit, which is the escalation pattern the developer wants to avoid.
- The runbook prescribes two parallel reviews of the spec, two of the plan and three after implementation, per slice: high token cost.
- Stores, lifecycle actions and profiles add surface a solo developer does not need.

## Most reusable across both

- Question policy: spec-kit's caps (3 markers, 5 questions, recommended answer, no-ask defaults, Assumptions section) plus OpenSpec's materiality test and its rule for which open questions may be deferred.
- Task rules: OpenSpec's (verification stated in each task, tests land in the same group) fit TDD better than spec-kit's optional tests.
- Bounded checks: spec-kit's `analyze` and `converge` as single passes that produce tasks rather than review rounds.
- Neither repository has role agents or a delivery supervisor; levels 0 and 2 have to come from elsewhere.
