# The current delivery pipeline: review counts, ambiguities and cost

Read on 2026-12-04, at commit `935e5bb`. This document holds what was found, not what to change.

## What was read

- The [deliver skill](../../.claude/skills/deliver/SKILL.md). The `delivery-manager` skill no longer exists: commit `6a1e4fb` moved it into `deliver`.
- The [delivery policy](../project/delivery-policy.md).
- The definitions of the four reviewers in `.claude/agents/`: `code-reviewer`, `critic`, `security-reviewer` and `architecture-reviewer`.
- The run records in [docs/runs/](../runs).

## How an agent reads the review limits

- **The limit is the same in every profile.** The policy gives "Review rounds: 2" for `light`, `standard` and `full` ([delivery-policy.md:66-70](../project/delivery-policy.md)).
- **The limit is counted per kind of review.** Step 8 says "at most as many reviews of each kind" ([SKILL.md:142](../../.claude/skills/deliver/SKILL.md)). That is 2 code reviews and, apart from them, 2 security reviews. It is not 2 reviews in all.
- **Two rounds mean one cycle of fixes.** When the second round asks for changes again, the run stops at the limit.
- **The critique is outside the limit.** It runs once per unit of work ([SKILL.md:140](../../.claude/skills/deliver/SKILL.md)).
- **The answer of `code-reviewer` to a challenge of the critic is not counted as a round.** It can still report new findings and change the verdict to "changes requested".
- **The architecture review has no limit.** It runs again after every change of the specification until the verdict is **fits** ([SKILL.md:111](../../.claude/skills/deliver/SKILL.md)).
- **The budget belongs to the run, not to the task.** Every new run of the skill gets the full budget again ([SKILL.md:41](../../.claude/skills/deliver/SKILL.md)).

## How many reviewers one run can start

| Profile                         | Architecture | Code review | Answer to the critic | Critique | Security | Total     |
| ------------------------------- | ------------ | ----------- | -------------------- | -------- | -------- | --------- |
| `light`                         | none         | 2           | none                 | none     | none     | 2         |
| `light` + `concern:security`    | none         | 2           | none                 | none     | 2        | 4         |
| `standard`                      | none         | 2           | 1 or more            | 1        | none     | 4 or more |
| `standard` + `concern:security` | none         | 2           | 1 or more            | 1        | 2        | 6 or more |
| `full`                          | 1 or more    | 2           | 1 or more            | 1        | none     | 5 or more |
| `full` + `concern:security`     | 1 or more    | 2           | 1 or more            | 1        | 2        | 7 or more |

A task as a whole has no ceiling. A stop at the limit, an `owner:rework` label or any finished run gives the next run a full budget again.

Other rules that raise the count:

- The areas `area:kernel`, `area:agents`, `area:claude` and `area:process` force at least the `standard` profile, so a change of one sentence in an agent file gets the critique.
- `concern:security` adds the security review to any profile.
- Work with no issue gets the `full` profile.
- After a fix that follows a security finding, the skill asks for "both reviews again" ([SKILL.md:141](../../.claude/skills/deliver/SKILL.md)).

## What the run records show

The records below were made under the earlier limit of 3 rounds.

| Run                                                              | Reviews                                                                                    |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [issue 31](../runs/2026-12-03-issue-31-release-automation.md)    | 3 code reviews and 1 security review, stopped at the limit                                 |
| [issue 53](../runs/2026-12-04-issue-53-pipeline-labels.md)       | 3 code reviews, plus an uncounted answer to the critic that held a should-fix finding      |
| [issue 86](../runs/2026-12-04-issue-86-auto-merge-diff-check.md) | 3 of 3 code reviews; the answer to the critic changed the verdict when no rounds were left |
| [issue 93](../runs/2026-12-04-issue-93-deliver-skill.md)         | 3 of 3 code reviews, stopped at the limit                                                  |

## Where the text allows more than one reading

1. **What a "round" is.** The policy says "review rounds", the skill says "reviews of each kind". Neither says whether the critique and the architecture review are among the "kinds".
2. **The uncounted answer to the critic.** In effect it is a review round outside the budget. "Send each challenge, once" can be read as one run per agent or as one run per challenge.
3. **The work changed and no rounds are left.** Step 8 covers only the case "the last review asks for changes". It does not cover the case where the review approved and then the critique or the security review forced a change of the code with the budget spent. Agents treat it as the limit.
4. **The security review spends the budget of the code review.** After its findings "both reviews again" are needed. With a limit of 2, such findings can be fixed only when the code review approved on its first round.
5. **Raising the profile at step 5.** "Add its steps and its limit of review rounds" ([SKILL.md:137](../../.claude/skills/deliver/SKILL.md)) can be read as "add 2 more rounds", not as "replace the limit".
6. **"Once per unit of work" against "the budget of a run".** The skill does not require reading the records of earlier runs. A new run does not know that the critique already ran, and runs it again.
7. **What a new run is.** When the run stopped at the limit and the user writes "continue" in the same session, the text does not say whether that is the same run with no rounds left or a new run with the full budget.
8. **Whether a request can raise the limit.** A request can add steps. Nothing is said about the number of rounds.

## The delivery of issue 93

Source: the [run record](../runs/2026-12-04-issue-93-deliver-skill.md). The task changed three text files.

### Sessions

Eleven agent sessions took part.

| Stage              | Sessions                                                                 | Outcome                                                                        |
| ------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| The parent session | 1                                                                        | started the manager, and in the end finished the task by hand                  |
| Run 1              | `delivery-manager` 1, `infra-developer` 3, `code-reviewer` 3, `critic` 1 | stopped at the review limit, nothing was committed                             |
| Run 2              | `delivery-manager` 1, `infra-developer` 1                                | the owner stopped it because it took too long; no review ran, no record exists |

After that the parent session corrected the text of the skill itself and opened pull request 95. The final text got no independent review.

The counts of findings by round were: 2 findings, then an approval, then a blocker and three should-fix findings. The blocker (a merge on a stale approval of the owner) was found by the critic.

### How the agents talked to each other

Only through the manager, never directly.

- Each agent saw only the task the manager wrote for it and returned its report to the manager.
- The manager passed the findings of others on word for word. The five challenges of the critic, for example, were sent by the manager to `code-reviewer` and `infra-developer`.
- The manager was itself a subagent then, so the chain was: the owner, the parent session, `delivery-manager`, the agents.
- Four questions for the owner reached the owner only after the run ended, through the parent session.

### Tokens

Exact numbers for issue 93 are not available.

- The delivery ran in the night of 2026-12-04, until about 03:15 UTC.
- The local transcripts of the project stop on 2026-12-03 at 19:13 UTC and start again on 2026-12-04 at 18:45 UTC.
- The session is not in the session list of the application either. Whether it was deleted or ran on another device is not known.
- The run record does not record tokens.

## Token usage of other deliveries

Measured on the deliveries of 2026-12-04 whose transcripts exist (issues 56 to 59 and 87 to 89). The totals include cache reads.

| Agent                          | Runs in the sample | Average per run | Range              |
| ------------------------------ | ------------------ | --------------- | ------------------ |
| `code-reviewer`                | 14                 | 0.8 million     | 0.2 to 1.9 million |
| `infra-developer`              | 9                  | 0.6 million     | 0.2 to 1.2 million |
| `critic`                       | 4                  | 0.33 million    | 0.2 to 0.5 million |
| `architecture-reviewer`        | 3                  | about 2 million | not recorded       |
| The lead session of a delivery | 7                  | not computed    | 2.5 to 8.2 million |

- **Cache reads are 95 to 97% of the volume.** An agent reads its whole context again on every step, and every such read is counted. Cache reads cost about ten times less than ordinary input. As a rough estimate, 8 million tokens on the counter cost about as much as 1.3 million ordinary input tokens.
- **An estimate for run 1 of issue 93.** These averages applied to the agents of run 1 give about 4.5 million tokens for the subagents and 2.5 to 8 million for the manager. This is an estimate from other tasks, not a measurement of issue 93.

## What spends the tokens

- **The cold start of every agent.** Each one reads the issue, the epic, the decision records and the rules of the project again.
- **The full verification in every round.** `code-reviewer` runs `pnpm test`, `pnpm typecheck` and `pnpm build` every time, also when the change is in Markdown. Its definition says "the verification, run in full" for a repeated review as well.
- **Full repeated reviews.** In issue 93 rounds 2 and 3 checked everything again. Commit `935e5bb` changed this: a repeated round looks only at what changed.
- **Rounds outside the budget.** The answer of the reviewer to the critic is one more review that is not counted.
- **A raised profile.** Any change in `.claude/agents` or `.claude/skills` gets at least `standard`, which means the critique.
- **Every reviewer on the most expensive setting.** All four have `model: opus` and `effort: high`.
- **The number of runs.** Each agent spends a moderate amount, but there are many runs and each starts from nothing. Issue 93 took about ten agent runs and three review rounds, and ended with no commit.

## Practices from the sources against the current pipeline

The sources are listed in [guides.md](guides.md).

| Practice                                                                                                                                                                                   | Source                                 | The current pipeline                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Several agents cost 3 to 10 times more tokens than one agent and pay off only on valuable tasks. Most coding tasks fit them badly.                                                         | Anthropic                              | The full pipeline runs on any task, a text change included.                                             |
| Splitting agents by role (planner, developer, tester, reviewer) often does harm: information is lost at every handoff. A separate verifier is the exception and works steadily.            | Anthropic                              | The reviewer is separate. `test-writer` and `logic-developer` are a split by role.                      |
| A verifier needs only the result, the criteria and the tools. A reviewer with a clean context looks only at the diff.                                                                      | Anthropic, Cognition                   | Every reviewer reads the issue, the epic, the decision records and the rules in full.                   |
| The author of the code filters the findings of the reviewer by its own context. This is the main means against looping and against work out of scope.                                      | Cognition                              | There is no filtering step: the manager sends everything above a nit to be fixed.                       |
| The first three or four fix iterations give most of the gain. After that the gain is close to zero.                                                                                        | arXiv, "Is Three the Magic Number?"    | A limit of 2 is within that estimate.                                                                   |
| A round limit is a budget, not a sign of quality. Blocking findings have to be counted per round: when their number does not fall, the run goes to a person.                               | Contrast Security                      | Issue 93 went exactly so: 2 findings, an approval, then a blocker and three should-fix. Nobody noticed. |
| Limits written only in a prompt are broken by agents. Counters and stops have to live in code.                                                                                             | arXiv, "A Gated Spec-Driven Workflow"  | The whole pipeline is the text of a skill. The manager counts the rounds itself.                        |
| Repeated reviews took 75% of the reviewer tokens. Six repeated reviews after a clean report found blockers again. The decision to repeat is better left to a person who is shown the cost. | the same paper                         | Repeats start automatically.                                                                            |
| Everything code can do is done by code. A second pass only removes weak findings and adds none. The result is 5 to 15 times fewer tokens.                                                  | arXiv, "OpenCodeReview"                | The critic works the other way: it only adds challenges and causes new rounds.                          |
| One reviewer with a merged checklist gives comparable quality at a cost tens of times lower than a set of narrow reviewers.                                                                | arXiv, "When Single Agent Is Enough"   | Up to four reviewers per task.                                                                          |
| Subagents get a cheaper model, and an agent gets a hard budget and a stop after three attempts on the same error.                                                                          | Claude Code documentation, Addy Osmani | All reviewers run on `opus` with `high` effort. There is no budget per agent.                           |
| A subagent can be resumed with its earlier context instead of starting a new one.                                                                                                          | Claude Code documentation              | Every repeated round starts from nothing.                                                               |

Notes on how reliable these rows are:

- The numbers from "A Gated Spec-Driven Workflow" and "When Single Agent Is Enough" come in part from a summary written by a model, not from the text that was read.
- The statement about resuming subagents also comes from such a summary of a page that was cut off.
- The arXiv papers are preprints on one or two benchmarks.
- In issue 93 it was the critic that found the real blocker. A second pass that only removes findings would not have found it.
