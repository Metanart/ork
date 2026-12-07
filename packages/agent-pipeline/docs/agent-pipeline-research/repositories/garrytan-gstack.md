# garrytan/gstack

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent read the repositories through the GitHub API on their default branches; nothing was cloned or run. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Read through `gh api` on `main` (v1.108.0.0, pushed 2026-12-05). Nothing cloned or run; a temporary file listing in the scratchpad was deleted. URLs are `https://github.com/garrytan/gstack/blob/main/<path>`.

## 1. What it is and how it runs

A set of Claude Code skills (63 top-level, 10 installed by default) backed by about 200 `bin/` helpers and hooks. There are no subagent definition files; everything is a skill.

- **Idea to design doc:** `/office-hours`.
- **Spec as a GitHub issue:** `/spec`.
- **Plan review:** `/autoplan` chains CEO, then design and DX if scope detects them, then eng, each from `plan-*-review/`, with one approval gate at the end.
- **Build:** the host agent; there is no coder skill.
- **Code review, QA, ship:** `/review`, `/qa`, `/gstack-ship` (tests, review panel, PR with receipt).
- **Parallel work:** `/captain`, where a controller runs lanes and merges.

## 2. Mapping to the three levels

- **Level 0:** `captain/SKILL.md`, `crew/docs/captain.md` and `captain/templates/` (brief, plan-ask, digest, report). It supervises and merges but does not plan an epic. `spec/SKILL.md` has an epic template (child issues, dependency graph), and autoplan exports `tasks.jsonl`.
- **Level 1:** the "lane" in `captain/templates/brief.md`. It plans with a sized autoplan, builds itself, runs ship itself, and uses subagents only as reviewers.
- **Level 2:** `review/specialists/*.md` (10 reviewers), red team, adversarial pass, a second-model "outside voice", `/qa`, and five rules for an implementing child in `scripts/resolvers/dispatch-rules.ts`.
- **Missing:** coder and tester role definitions, test-first flow, epic decomposition, and tracking delivery against requirements.

## 3. Scaling by task size

Mostly decided by deterministic helpers, not model judgment.

- **Autoplan scope gate** (`autoplan/SKILL.md`): at most 3 low-risk files triggers one question offering a fast path.
- **Kinds** (`autoplan/DRIVER.md`; `docs/unattended.md`, "Kinds"):
  - `--kind fix`: no plan review, but owes a repro or failing test.
  - `--kind feature`: one reviewer with merged CEO and eng lenses, one round.
  - `--full`: every phase, both voices.
  - The lean kind is the default only for unattended runs on Capy; interactive stays full.
- **Reviewers by diff size** (`review/references/specialist-dispatch.md`): under 50 lines none (state-machine check excepted); 50–300 only risk-matched; over 200 adds red team; a docs-only diff gets none. A specialist with 0 findings in 10+ runs is skipped automatically.

## 4. Decision rights (the core mechanism)

- **Six principles** (`autoplan/SKILL.md`, "The 6 Decision Principles & Classification"): completeness; fix everything in a small blast radius (under 1 day, under 5 files, no new infrastructure); pragmatic; DRY; explicit over clever; bias toward action. Each phase has tiebreakers.
- **Three classes per question:**
  - Mechanical: decided silently.
  - Taste (close options, borderline scope, reviewers disagree): decided, then listed at the final gate.
  - User Challenge (both reviewers want to change the user's stated direction): never auto-decided and never asked mid-run; it becomes an approval item at the final gate.
- **Default answer** (`autoplan/sections/intake-and-preflight.md`, "What Auto-Decide Means"): auto-decide replaces the user's answer, not the analysis; the option marked recommended wins, and principles break ties.
- **Guard against invented caution:** no restriction without a "concrete named harm"; a scope-narrowing option is never the recommended default without one.
- **One gate** (`autoplan/sections/gate-and-completion.md`): `gate.json` renders a one-page owner brief, seven decisions per page, each showing the default taken. The reply `rec` accepts everything; unparsed replies are re-presented, never guessed. Revisions are capped at 3 cycles.
- **Session kind** (`references/preamble-full.md`, "Tool resolution"; `docs/unattended.md`): spawned or unattended agents never ask and take the recommended option. Consent, destructive, irreversible and unrecommended questions become pending items; an agent never approves the gate itself.
- **One-way doors** (`scripts/question-registry.ts`, `scripts/one-way-doors.ts`): destructive actions, architecture or data-model forks, scope additions over a day, and security choices are always asked. Two-way questions can be silenced per question, only by the user's own message.
- **Owner versus controller** (`crew/docs/captain.md`, "Roles", "The ask format"): the owner decides product and behaviour, spend over cap, anything published outside the repo, thresholds, and destructive actions. The controller decides the rest. Standing approvals are cited, not re-asked. Asks are lettered lines with the recommendation as option 1, and "do it" accepts all.
- **Logs:** a "Decision Audit Trail" table in the plan (phase, classification, principle, rationale, rejected option); `decisions.jsonl`; `decisions.tsv`; an Approvals table holding the owner's exact words.
- **Shadow predictor:** `autoplan/shadow-decider.md` forecasts the owner's gate answers for later comparison. It measures; it does not decide.

## 5. Review and verification

- **Plan review:** each phase gets a fresh-context subagent that sees only the plan's implementation section, plus a reviewer from another model family. Disagreement becomes a taste item.
- **Code review:** the parent runs the checklist; specialists are fresh subagents given a checklist path and reading the diff themselves, returning JSONL or `NO FINDINGS`.
- **Filtering:**
  - A binary floor: blocking only if it would fail a test, break production, or lose data or secrets (`docs/review-policy.md`).
  - A four-part evidence gate (`review/references/blocker-gate.md`): `path:line`, verbatim quote, reachable trigger, callers checked.
  - Confidence thresholds and deduplication by fingerprint.
  - A "lead judgment" pass that drops nits, hypotheticals and "different design" (`review/sections/review-army.md`).
  - Blocker, should and nit are defined; a nit never earns another pass.
- **Limits:**
  - `/review`: 3 fix cycles, then stop and report non-convergence.
  - Ship: 2 rounds per PR, counted across runs. Round 2 reads only the new range; a round-2 fix gets one read-only full review. Then it ships with open notes or stops with the blocker named; "The cap approves nothing."
  - Autoplan: 1 round, a second only for High or Critical findings.
  - QA: one retry then revert; stop after 2 reverts.

## 6. Handoffs

- **Artifacts:** design doc; plan file split into `## Implementation plan` and `## Review record`; run directory (`gate.json`, `decisions.jsonl`, `findings.jsonl`, `tasks.jsonl`, `review-record.md`); test plan file; review log; ship receipt in the PR body; READY block; `reports/<lane>.md`.
- **Lane brief fields:** Owns, Do not touch, Plan, Spend cap, Read (paths, never pasted text), Done when.
- **Status vocabulary:** DONE, DONE_WITH_CONCERNS, BLOCKED, NEEDS_CONTEXT.
- **Reports:** under 250 words, opening with "Failed or skipped", "Unverified", "Also changed".

## 7. Cost controls

- **Models** (`docs/model-policy.md`): frontier tier for independent plan review, smart tier for building and coordinating, with a break-even formula. Blocking reviewers stay on the same model family at full or medium effort; only non-blocking audits run at low effort.
- **Budgets:** ship `--token-cap` with reservations; `verdict=delegate` hands remaining steps to a fresh child (`ship/sections/budget-handoff.md`); per-lane spend caps; a daily spend audit.
- **Context hygiene:** a 350-token preamble stub with the full preamble on demand; skeleton `SKILL.md` files that load sections only at their trigger; a CI-checked `docs/context-bill.md`. Subagents are used only for throwaway parallel work, fresh-eyes review or another model family, never to run the lane's own procedure.

## 8. Evidence of quality

- 1,602 top-level test files, eval workflows in CI, and a public eval repo with preregistrations.
- The README reports results with caveats, including negatives: plan reviews "have not shown a measured gain yet"; `/review` cost 8.9x a plain review; in a Nov 27 pilot the full `/review` sequence completed in 0 of 20 runs.
- Two skills were deleted after losing to a plain prompt (`docs/cut-skills.md`).
- Key files last changed between 2026-11-25 and 2026-12-04; `CHANGELOG.md` is 3.2 MB.

## 9. Files most worth reading

| Path                                                                 | Lines | Last changed | Why                                                        |
| -------------------------------------------------------------------- | ----- | ------------ | ---------------------------------------------------------- |
| `autoplan/SKILL.md`                                                  | 138   | 2026-12-03   | Principles, three decision classes, scope gate             |
| `autoplan/sections/gate-and-completion.md`                           | 134   | 2026-12-02   | Audit trail and the single gate                            |
| `autoplan/DRIVER.md`                                                 | 155   | 2026-12-03   | Fix, feature and full kinds; round caps; unattended gate   |
| `docs/review-policy.md` (first 130 lines)                            | 1339  | 2026-12-03   | Blocking floor, blocker/should/nit, two-round convergence  |
| `review/sections/review-army.md`                                     | 290   | 2026-12-04   | Reviewer selection, subagent prompt, lead judgment         |
| `review/references/blocker-gate.md`                                  | 67    | 2026-12-04   | Evidence gate for blocking findings                        |
| `references/preamble-full.md`                                        | 344   | 2026-12-02   | Question format, session kinds, status protocol            |
| `crew/docs/captain.md` (with `captain/templates/brief.md`, 59 lines) | 999   | 2026-12-04   | Owner, controller and lane roles; ask format; lane context |

## 10. Weak points and red flags

- **Not portable as-is:** the prompts call gstack binaries and hooks throughout and are dense with internal ticket codes (GST-3562, R65, K1).
- **Over-prescriptive:** heavy use of MANDATORY, STOP and never; the phase close is a seven-step readback; hooks exist because models skip steps.
- **Token-heavy:** a full ship run reads about 91k tokens of instructions; plan-review sections are 1,758–1,937 lines each; every phase uses two reviewers.
- **Heavy on small tasks:** full autoplan forbids one-line "no issues" sections, and eng review is told to "never reduce" scope.
- **Scope growth:** the completeness principle pushes that way; later rules were added to cut it back.
- **`/spec` escalates everything:** it interrogates in rounds of 3–5 questions with "Do NOT proceed" gates, which reproduces the "every question goes to the human" pain.
- **Captain is oversized for a solo developer:** it is built around merge trains for dozens of lanes.
- **High churn:** key files change daily, and the measured results predate the current defaults.
