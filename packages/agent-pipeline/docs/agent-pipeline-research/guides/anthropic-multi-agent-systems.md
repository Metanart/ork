# Anthropic: when to use multi-agent systems, and the multi-agent research system

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent fetched the pages named below and answered a fixed list of questions about them. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Both pages fetched successfully (HTTP 200). Page 1: https://claude.com/resources/articles/building-multi-agent-systems-when-and-how-to-use-them (dated Jan 23, 2026). Page 2: https://www.anthropic.com/engineering/multi-agent-research-system (Jun 13, 2025). Both were read in full. Quotes are kept short and most content is paraphrased, since both are non-preapproved sources.

a) When to use multi-agent [Page 1]

- Worth it in three cases: context pollution degrades performance, tasks can run in parallel, and specialization improves tool selection or focus.
- Otherwise coordination costs usually exceed the benefit. Start with the simplest approach that works.
- A well-designed single agent "can accomplish far more than many developers expect."
- Token multiplier: multi-agent implementations "typically use 3-10x more tokens" than single-agent for equivalent tasks (overhead from duplicated context, coordination messages, and handoff summaries).

b) Verification / review subagent [Page 1]

- Described as a pattern that "consistently works well across domains." A dedicated agent only tests or validates the main agent's work.
- It works because verification needs little context transfer, so the verifier can black-box test without the build history.
- Give the verifier: the artifact, clear success criteria, and verification tools. It does not need the reasons the artifact was built that way. The example prompt requires running the complete test suite before marking PASS.
- Named failure mode, "the early victory problem": the verifier runs one or two tests, sees them pass, and declares success. Called the most significant failure mode.
- Mitigations: concrete criteria (run the full suite and report all failures, not "make sure it works"), comprehensive checks, negative tests, and an explicit "MUST run the complete test suite" instruction.
- Scope: QA, compliance checks, output validation, and factual verification.
- A more capable orchestrator can often judge subagent output directly, so a separate verifier is most useful with weaker orchestrators, specialized tools, or explicit checkpoints.

c) Context and role splitting [Page 1]

- Pass a subagent only what its subtask needs. The example returns a compact summary (about 50-100 tokens) rather than full order history.
- Isolation pays off when a subtask produces more than about 1,000 tokens of mostly irrelevant output, has clear extraction criteria, or is a lookup needing filtering.
- Splitting by role (planner / implementer / tester / reviewer) is called "problem-centric decomposition" and "often counterproductive." It causes a "telephone game" where information degrades at each handoff. In one experiment with those roles, subagents spent more tokens on coordination than on work.
- Preferred approach is "context-centric" decomposition: the agent that builds a feature also writes its tests. Split only where context can truly be isolated.
- Good splits: independent research paths, components with clean interfaces, blackbox verification. Poor splits: sequential phases of the same work, tightly coupled components, work needing shared state.

d) Page 2 [Anthropic research system]

- Token multipliers: agents "typically use about 4× more tokens than chat interactions"; multi-agent systems "use about 15× more tokens than chats."
- Performance variance: token usage alone explains about 80% of variance on BrowseComp. Tool-call count and model choice bring the total to 95%.
- Effort scaling (prompt guidance): simple fact-finding uses "1 agent with 3-10 tool calls"; direct comparisons use "2-4 subagents with 10-15 calls each"; complex research may use "more than 10 subagents with clearly divided responsibilities." Early versions wrongly spawned 50 subagents for simple queries.
- Delegation needs an objective, output format, tool and source guidance, and task boundaries. Vague delegation caused duplicated searches.
- Poor fits: tasks where all agents must share the same context, many inter-agent dependencies, and most coding tasks (fewer parallelizable pieces than research). Agents are "not yet great at coordinating and delegating" in real time.
- Good fits: valuable tasks with heavy parallelization, information exceeding one context window, and many complex tools.
- Headline: Opus 4 lead with Sonnet 4 subagents beat single-agent Opus 4 by 90.2% on the internal research eval.

Nothing requested was missing from either page.
