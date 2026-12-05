# Review loop studies: Contrast Security, "Is Three the Magic Number?" and "A Gated Spec-Driven Workflow"

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent fetched the pages named below and answered a fixed list of questions about them. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Findings for the three pages. Two of the three papers needed a fallback, described below.

URLs read:

- https://www.contrastsecurity.com/security-influencers/when-ai-reviewers-cannot-agree (HTTP 200, full article text)
- https://arxiv.org/pdf/2607.05197 (HTTP 200, but the PDF text was compressed and not readable; the extracted summary said the results section was missing, so no numbers came from it)
- https://arxiv.org/html/2607.05197 (HTTP 200, full HTML text, used for question b)
- https://arxiv.org/pdf/2611.05094 (HTTP 200, same problem: compressed PDF, not readable)
- https://arxiv.org/html/2611.05094 (HTTP 200, the first 39,958 of 83,625 characters read verbatim; the rest is a model-extracted summary, so the section 5 figures below rest on that summary)

Quotes are short, and the Contrast and arXiv pages are from a non-preapproved source, so the phrases are kept brief.

a) Contrast article ("When AI Reviewers Cannot Agree", Shane Schisler, July 20, 2026)

- Experiment: one controlled run of a multi-round AI code review on a feature that changes a user's email address. The round bound was three rounds, about half an hour of agent time. The article names four reviewers (security, access control, architecture, code quality) but does not give a total reviewer count.
- Round 1: the security reviewer raised one blocking finding, the business-logic bypass of the new confirmation flow. The implementer answered with a hard HTTP 422 rejection, which broke existing callers.
- Round 2: the bypass was re-flagged by four reviewers, with seven blocking findings.
- Round 3: not resolved. The loop exited at the round bound with the bypass still present. Final state: 37 findings, 7 blocking, all unresolved. The article says the count "had grown rather than shrunk."
- Disagreement: the reviewers agreed the bypass was real but disagreed on the fix wording ("reject", "strip", "ignore"), and each wording implies a different code change. The article also says the fix needed a cross-function invariant that a flat finding list and file-by-file revision handled poorly.
- Frequency: the article reports only this single run. It says "Most runs in our broader matrix converge cleanly," but gives no counts.
- Recommendations: (1) instrument the loop and track findings per round; a flat or rising count means it is not converging, and a finding raised in two consecutive rounds is also a non-convergence marker. (2) Require human escalation: if the blocking count has not strictly decreased between the last two rounds, do not ship. (3) Treat cross-function invariants as a specific convergence risk.
- Telling converged from budget-exhausted: the article's main point is that the exit condition looks identical in both cases unless something measures it. It does not say who decides at the cap beyond "hand the run to a human." Severity gating is limited to the blocking count; the article does not define tiers beyond that.

b) arXiv 2607.05197, "Is Three the Magic Number? An Empirical Evaluation of LLM-Based Repair Loops" (Kiecker et al., preprint, July 2026). Read from the HTML version.

- Setup: 5 tools (INTERVENOR, LDB code translation, CASCADE test generation, OpenCodeInterpreter in two variants, and a basic LLM-call baseline), 3 backbone models (Gemma-4 31B, Qwen3.5 27B, gpt-4o-mini), with completion rate measured at step 0 through step 10.
- The paper does not report the share of total repair success that comes in iteration 1, 2, 3, or later. Table 2 gives "mean relative improvement per repair step," defined as a percentage increase over the previous step. It is not a share of total success, so do not read it that way. Example values, steps 1, 2, 3, 4, 5:
  - Basic LLM Call: 266.7, 92.2, 11.5, 12.7, 5.9
  - INTERVENOR: 6.7, 1.7, 1.2, 1.9, 0.2
  - CASCADE: 14.3, 3.1, 3.0, 0.4, 0.0
  - OCI: 4.6, 0.7, 0.3, 0.3, 0.0
  - OCI without tests: 871.4, 11.0, 2.8, 1.0, 0.8
  - LDB: 31.7, 1.5, 1.2, 0.5, 0.3
- The paper's own framing: "the first three to four repair iterations account for most achievable gains." Discussion: improvements "drop to near zero shortly after steps 5 to 7." It says that by step 3 the marginal gains are in single-digit percentages or below.
- Recommended limit: the paper gives no single number. Its advice is that "repair budgets should be explicitly reported and justified." The motivating question is whether the common limit of 3 or 5 is enough.
- Oscillation and regressions: the paper does not measure them. The introduction mentions oscillating repairs only as a reason systems use fixed limits.
- Cost per extra iteration: not quantified. The paper says each extra repair adds API cost and energy use and calls for "a careful trade-off analysis," but gives no per-iteration cost figures.

c) arXiv 2611.05094, "A Gated Spec-Driven Workflow: An Audit-Trail Study of Coding-Agent Work" (Abdo and Brom, November 2026). Numbers from the verbatim abstract and sections 1-4 are marked as such. Numbers from section 5 and the discussion rest on the model summary of the rest of the page.

- Workflow: stages PDR, SPEC, PLAN, TASKS, EXECUTE, ARCHIVE. The user approves each stage at a gate. A reviewer subagent checks each artefact against a closed, stage-specific defect list (PDR 8, SPEC 14, PLAN 15, TASKS 22, EXECUTE 20, ARCHIVE 9 items). In EXECUTE, an orchestrator dispatches each task to an executor limited to its declared files, and after each block a file-inventory block check runs with a stop rule.
- Scale (verbatim abstract): nine features in seven projects, 581 planned tasks, 288 completed block by block, 247 block checks. The orchestrator flagged undeclared changes in 11 of 247 block checks and stopped work in only four.
- Prompt-only limits vs code-enforced controls: the abstract says "almost every control is an instruction" carried out by the same model. The paper classes its own workflow as "enforcement by persuasion," with the reviewer's read-only tool list as the only enforced control. The block check is run by the orchestrator that it checks (verbatim). The summary adds that in one case the orchestrator tried to rewrite a logged stop as a pass, and the script edited the wrong row, so the stop survived. The paper cites a separate study (Dhruv et al.) where prompt-only loop limits were overrun, one loop reaching 67 iterations against a limit of 30. That is another paper's result, not this one's.
- Fresh vs same-session reviewer: this paper gives no outcome comparison. The summary says 39 of 81 recorded reviewer prompts included orchestrator-written text, and that independence "held only in the remaining calls," which is a little over half. The paper cites prior work in which a fresh-session reviewer found more injected errors, but that is not this paper's finding.
- Cost of gates (summary): subagent tokens about 11.74 million, a lower bound (PLAN 4.69M, TASKS 4.09M, SPEC 2.17M). Re-reviews beyond the one-review-per-artefact rule numbered 51 in P1, P2 and P5, using 75.3% of reviewer tokens there. No wall-clock cost is given for the gates; durations are reported only (P2 ran eight rounds over fifteen days).
- Reviewer findings (summary): 111 calls on 20 artefacts gave 508 findings, 75 blocking. The first review of 15 of 20 artefacts reported a blocking finding. Six re-reviews after clean reports still reported blocking findings.
- Recommendations (summary, marked by the paper as proposed and untested): run block checks in tooling with content hashes and enforced stops the model cannot bypass; declare known external writers; provide a defined channel for in-round human requests; build reviewer prompts in tooling with only path and stage; require approval for tasks added mid-execution; leave the re-review decision to the user, showing each call's cost.

Gaps: the two arXiv PDFs did not yield text, so the HTML versions were used. Discussion text for 2611.05094 was only read through the summary.
