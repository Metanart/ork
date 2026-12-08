# Code review agent studies: "When Single Agent Is Enough" and "OpenCodeReview"

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent fetched the pages named below and answered a fixed list of questions about them. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

## Fetch status

- **Page 1 (arXiv 2611.23283):** The PDF returned binary data, so I used the HTML version https://arxiv.org/html/2611.23283 instead. It was readable for the first ~40K of 117K characters. The rest comes from a model-extracted summary and is marked "(summary)" below.
- **Page 2 (arXiv 2608.09290):** The PDF also returned binary data, so I used https://arxiv.org/html/2608.09290 instead. It was readable for the first ~40K of 79K characters. The rest comes from a model-extracted summary and is marked "(summary)".
- **Page 3 (https://docs.inkeep.com/guides/agent-engineering/workflow-orchestrators):** HTTP 404 Not Found. This is a permanent failure, so requesting the same URL again would fail the same way. I did not try variants. The URL may be wrong or the page may have moved. Nothing below is from page 3.

## a) Page 1: "When Single Agent Is Enough" (Li, Dam, Ahmed)

- **What was compared:** Multi-agent (MA) against single-agent (SA) code review, for two tasks: review comment generation (RCG) and code refinement (CR).
  - MA: Hydra Reviewer, 18 dimension-specific agents. SA counterpart: C-ChatGPT, which merges the 18 prompts into one.
  - Also MA-ReAct against SA-ReAct, both built on ReAct tool-using agents. CodeAgent was excluded because its outputs were irrelevant.
  - Backbone: GPT-4o-mini at temperature 0. Dataset: CuRev, Java only, 328 sampled instances.
- **Abstract:** SA "perform comparably to—and sometimes outperform—MA systems."
- **Quality, RCG (Table 1, verbatim).** Columns are Conciseness / Clarity / Relevance / Accuracy (accurate / partially accurate) / Validity:
  - Hydra Reviewer: 6.28 / 7.97 / 8.27 / 48.6% / 21.0% / 89.3%
  - C-ChatGPT: 7.42 / 8.68 / 8.72 / 55.8% / 15.4% / 94.7%
  - MA-ReAct: 6.68 / 8.22 / 8.23 / 74.9% / 11.0% / 79.6%
  - SA-ReAct: 6.87 / 8.61 / 8.56 / 63.6% / 25.7% / 97.8%
  - The authors report the SA-vs-MA differences in conciseness, clarity and relevance as statistically significant.
- **Quality, CR:**
  - CodeBLEU, generated comments (Table 4): Hydra 0.41, C-ChatGPT 0.40, MA-ReAct 0.42, SA-ReAct 0.42.
  - CodeBLEU, human comments (Table 5): Hydra 0.43, C-ChatGPT 0.44, MA-ReAct 0.42, SA-ReAct 0.42.
  - LLM-judge issue counts (Table 2, verbatim) are lower for C-ChatGPT in most dimensions. Example: semantic correctness 1.64 (Hydra) vs 0.94 (C-ChatGPT). The summary says this difference is significant in 15 dimensions.
  - The judges correlate with two human annotators at Pearson 0.395 to 0.684 (verbatim).
- **Cost (summary):** Average tokens per instance.
  - RCG: C-ChatGPT 1,610 vs Hydra 47,222. SA-ReAct 3,667 vs MA-ReAct 35,031.
  - CR: C-ChatGPT 1,645 vs Hydra 47,627. SA-ReAct 2,571 vs MA-ReAct 50,407.
  - Tool calls (MA-ReAct vs SA-ReAct): 3.95 vs 2.35 on RCG, 0.89 vs 0.40 on CR.
  - The summary quotes the authors: SA approaches are "more cost-efficient than MA-based approaches."
- **When multiple agents are justified:** The text I read does not give explicit conditions. The authors say MA "introduce substantial system complexity and runtime overhead." They also warn against "defaulting to MA architectures" without weighing trade-offs (summary). The summary says their limitations section suggests MA-ReAct could be hurt where "cross-dimensional tool synergy is important" (summary). I did not verify this limitation text myself.

## b) Page 2: "OpenCodeReview" (Li et al., Alibaba and Nanjing University)

- **What "determinism over non-determinism" means:** Keep the model for open-ended judgment, but fix the parts of the pipeline that can be fixed. The abstract calls this "deterministic engineering for uncertain agents." It injects determinism at three points, each of which the summary describes as follows.
  1. **Rule-Guided Dispatch (plain code):** Code filters files by extension allowlist, default exclusions, and a size cap. A four-tier rule chain (ad-hoc, project, user-global, built-in) picks review criteria. Code starts one SubAgent per file in parallel.
  2. **Grounded File Review (code bounds the model):** The model chooses tool calls within a ReAct loop. Code enforces six fixed tools with output caps, a 30-iteration bound, empty-round detection, and context compression at 60% and 80%. The summary also gives a 500-line file-read cap and a 10 s search timeout.
  3. **Independent Reflection (model judges, code enforces):** A separate reflector sees only the diff, not the agent's exploration. It can only remove comments, and if its output cannot be parsed, all comments are kept.
  - Line anchoring is mostly code: diff-hunk matching first, with an LLM only as a last resort (summary).
- **Quality (verbatim abstract):** On AACR-Bench (200 PRs, 10 languages, 1,505 expert-verified comments), it gets "up to 2.17× higher SEM-F1 (25.10% vs. 11.57% for the same model under Claude Code)." It was tested across six LLM backends.
- **Quality and cost, Claude-4.6-Opus (summary):** OpenCodeReview SEM-F1 25.10% (precision 33.90%, recall 20.00%), about 385K tokens and 1m23s per sample. Claude Code 11.57% (precision 7.23%), about 5,664K tokens and 13m06s.
- **Cost (abstract, verbatim):** "consuming 5–15× fewer tokens" than the baselines.
- **Across models (summary):** OpenCodeReview SEM-F1 17.90% to 25.10%. Claude Code 10.93% to 14.13%. Codex (GPT-5.5) 8.36%.
- **Design recommendations for a cheap review agent:** The summary says these six points are its own synthesis of the paper, not statements the paper makes. I did not verify them against the paper text.
  1. Fix scope with rules in code before any model call.
  2. Avoid a general shell. Give task-specific tools with hard output limits and timeouts.
  3. Isolate context per file with parallel sub-tasks.
  4. Bound the loop with an iteration cap, a stall detector, and compression thresholds.
  5. Do not trust model line numbers. Use a fallback anchoring chain.
  6. Add a filter-only reflection pass that can only delete comments, judged against less context. Let it fail open.
- **Caveats (summary):** One benchmark, one judge, and two commercial baselines. SEM-F1 does not measure actionability or severity.

## c) Page 3: Inkeep workflow-orchestrators guide

- Not answered. The page returned HTTP 404, so there is nothing to report on artifacts, review-fix loop bounds, orchestrator context, quality gates, or cost.

## URLs actually read

- https://arxiv.org/html/2611.23283 (read)
- https://arxiv.org/html/2608.09290 (read)
- https://arxiv.org/pdf/2611.23283 (binary, not readable; saved locally by the harness)
- https://arxiv.org/pdf/2608.09290 (binary, not readable; saved locally by the harness)
- https://docs.inkeep.com/guides/agent-engineering/workflow-orchestrators (HTTP 404)
