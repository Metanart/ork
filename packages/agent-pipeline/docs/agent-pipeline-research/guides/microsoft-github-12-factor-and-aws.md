# Microsoft orchestration patterns, GitHub on agents.md, 12-factor agents and AWS

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent fetched the pages named below and answered a fixed list of questions about them. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Report on the four pages. Page 1 is summarized in part by a model; the parts marked [summary] rest on that, not on verbatim text.

**1. Azure Architecture Center: AI agent orchestration patterns**
https://learn.microsoft.com/azure/architecture/ai-ml/guide/ai-agent-design-patterns

- Date: ms.date 2026-02-12; updated_at 2026-12-04 (page metadata). The rendered text itself shows no date.
- Complexity ladder: direct model call, single agent with tools, multiagent orchestration. Use the lowest level that reliably meets requirements. A single agent with tools is often the enterprise default, and it should have iteration limits against infinite tool-call loops.
- Patterns (use / avoid):
  - Sequential: fixed linear pipeline with clear dependencies. Avoid when stages are parallelizable, when backtracking is needed, or when routing is dynamic.
  - Concurrent: independent perspectives, latency-sensitive. Avoid when agents depend on each other, when shared state conflicts, or when there is no conflict-resolution strategy.
  - Group chat: consensus, brainstorming, maker-checker. Avoid when a linear pipeline suffices, or when the manager cannot tell whether the task is complete. Recommends keeping it to three or fewer agents.
  - Handoff: the right specialist emerges mid-process. Avoid when routing is deterministic, or when loops and bouncing are hard to prevent.
  - Magentic: open-ended problems with no predetermined path, with a task ledger. Avoid when the path is deterministic, when the work is time-sensitive, or when stalls are likely.
- Maker-checker: the checker needs clear acceptance criteria. Set an iteration cap, and define fallback when the cap is hit (human escalation, or a quality warning with the best result). [summary: a fuller explanation is in the truncated part.]
- Context between agents [summary]: decide between full raw context and a compacted summary. Monitor context size, and persist shared state externally with minimum scope.
- Reliability, cost, observability [summary]: timeouts, retries, graceful degradation, circuit breakers, validating output before passing it on. Each agent multiplies model calls, so match model size to task. Instrument all agent operations and handoffs. Use scoring rubrics or LLM-as-judge rather than exact-match tests.
- Anti-patterns (verbatim list, paraphrased): a complex pattern where sequential or concurrent would do; agents without meaningful specialization; ignoring multi-hop latency; sharing mutable state between concurrent agents; mismatching deterministic and nondeterministic workflows; ignoring resource limits in concurrent runs; letting context windows grow unchecked.

**2. GitHub Blog: How to write a great agents.md (2,500+ repos)**
https://blog.github.com/ai-and-ml/github-copilot/how-to-write-a-great-agents-md-lessons-from-over-2500-repositories/

- Note: the original github.blog URL returned 301 to this blog.github.com URL. The path is identical and I read this target.
- Date: published November 19, 2025; updated November 25, 2025.
- Six core areas: commands, testing, project structure, code style, git workflow, and boundaries.
- Common failures: vague personas ("You are a helpful coding assistant"). Good files give a specific persona, exact commands, boundaries, and examples.
- Specialist agents: @docs-agent (writes to docs/, never touches src/), @test-agent (writes to tests/, never removes failing tests unless the user authorizes it), @lint-agent (style-only fixes, never logic), @api-agent (modifies routes, asks before schema changes), @dev-deploy-agent (dev environments only, needs approval for risky steps).
- Boundaries: three tiers, "Always do", "Ask first", "Never do". Example "Never" items: commit secrets, edit node_modules/ or vendor/.
- Also recommends putting executable commands early, and "code examples over explanations". Starting template is in the page.

**3. humanlayer/12-factor-agents README**
https://github.com/humanlayer/12-factor-agents

- Date: none shown in the README text.
- The README lists the twelve factors by name only, with no one-line descriptions. Each name links to a separate content file, which I did not fetch:
  1. Natural Language to Tool Calls
  2. Own your prompts
  3. Own your context window
  4. Tools are just structured outputs
  5. Unify execution state and business state
  6. Launch/Pause/Resume with simple APIs
  7. Contact humans with tool calls
  8. Own your control flow
  9. Compact Errors into Context Window
  10. Small, Focused Agents
  11. Trigger from anywhere, meet users where they are
  12. Make your agent a stateless reducer
- Also listed: Factor 13, "Pre-fetch all the context you might need", as an honorable mention.
- The README says the factors are for taking "small, modular concepts" from agent building into existing products, not adopting a full framework.

**4. AWS Prescriptive Guidance: Agentic AI patterns and workflows on AWS (introduction)**
https://docs.aws.amazon.com/prescriptive-guidance/latest/agentic-ai-patterns/introduction.html

- Date: none shown on the page.
- The page is only the introduction. It covers agent patterns (reasoning, retrieval-augmented, coding, voice, workflow orchestrators, multi-agent), LLM workflows (prompting and planning), and agentic workflow patterns (orchestration, subagent delegation, event-based coordination, observability, control). It maps these to AWS services.
- Its main message is to build agents that act autonomously but stay controllable, connecting event-driven architecture with agentic alternatives.
- It names no specific recommendations in the introduction. Its series companion guides are listed, and the pattern details are in the rest of the guide, which I did not fetch.

Final URLs read: the four URLs above, plus the blog.github.com redirect target for item 2.
