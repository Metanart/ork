# Cognition: "Multi-Agents: What's Actually Working" and "Don't Build Multi-Agents"

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent fetched the pages named below and answered a fixed list of questions about them. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Both pages were read. Both URLs returned 301 redirects from cognition.ai to cognition.com with the same path. I followed them because the paths match and the content is the same article. Final URLs read:

- https://cognition.com/blog/multi-agents-working (HTTP 200, "Multi-Agents: What's Actually Working" by Walden Yan, dated 2026.04.22)
- https://cognition.com/blog/dont-build-multi-agents (HTTP 200, "Don't Build Multi-Agents" by Walden Yan, dated 2025.06.12)
  Both pages were complete, with no truncation. Quotes are under 15 words each.

a) Page 1 (multi-agents-working), coding setups that work:

- Working patterns keep writes single-threaded. Other agents contribute intelligence rather than actions. Parallel-writer swarms still lack meaningful adoption.
- Code-review loop: Devin Review catches "an average of 2 bugs per PR," and "roughly 58%" of those are severe (logic errors, missing edge cases, security issues).
- Loops run until most bugs are resolved before a human opens the PR. The author says the system "will loop through multiple code-review cycles." This "isn't always great since it can take a while."
- Clean context is the key design choice. The author says the technique works best when coder and reviewer "do not share any context beforehand." Reasons given: the reviewer reasons backward from the implementation without the spec, can question user-instructed insecure patterns, and avoids context rot. The reviewer "only look[s] at the diff." The author says same-model agents are not self-biased in a human-like way.
- Communication: the coder must use its broader context (user instructions, decisions) to filter reviewer findings. The author says this filtering is "key to preventing looping, disobeying the user, doing work that is out of scope." He says "dedicated prompting" lets models make "reasonable judgment calls" here.
- Problems named: looping, disobeying the user, out-of-scope work. The reviewer lacking context is the reason for the clean-context design, and the filtering step is the mitigation. No explicit disagreement-resolution protocol is described.

b) Page 1, planner/manager with cheaper workers ("Smart Friend"):

- Architecture: the cheaper primary model can call a smarter model as a "smart friend" tool when a task seems tricky. The author notes the primary model must "know how to talk to smart friend." The usual inverted setup, with a smart manager delegating to small subagents, is the reverse of this.
- Context sharing: the author says "a fork of the full context of the primary model" is "a reasonable 80/20 solution."
- Results: the SWE-1.5 primary paired with Sonnet 4.5 was not good enough. The author says "the quality ceiling was set by the primary." SWE-1.6 "closes enough of that gap that the pattern starts to pay off," but is "still not where we want it." The author calls this "a training problem."
- The pattern worked across frontier models (Claude and GPT together), where the "delegation logic becomes a capability router."
- Cost: the stated motivation is that "frontier intelligence will soon be too expensive (and perhaps slow) for most day-to-day tasks." The author says the "cost and speed wins were real." Multi-agent systems are framed as "a natural answer" to frontier capability at lower cost.
- Separate: a manager Devin delegating to child Devins is live. Managers default to being "overly prescriptive," and agents "assume they share state with their children."

c) Page 1, what still does not work:

- Weaker-primary smart-friend setups. The author says this is "still an open problem."
- Unstructured swarms (arbitrary agent networks negotiating) are "mostly a distraction." The author prefers "map-reduce-and-manage."
- Cross-agent communication does not happen by default. Child agents do not write back to managers unless trained or prompted to.
- Open problems are "all communication problems," for example "How does a weaker model learn when to escalate?" and "How do you transfer context between agents without drowning the receiver?"
- Parallel-writer swarms still see little adoption.

d) Page 2 (dont-build-multi-agents, dated 2025.06.12):

- Principle 1: "Share context, and share full agent traces, not just individual messages." Principle 2: "Actions carry implicit decisions, and conflicting decisions carry bad results."
- The author says Principles 1 and 2 are "so critical" that you should "by default rule out any agent architectures that don't abide by them."
- Traces versus summaries: the author argues against passing only the subtask message, because multi-turn history and tool calls can change the task's meaning (the Flappy Bird example). Full traces are the default. He also describes a separate compression model that condenses action and conversation history into "key details, events, and decisions." He calls this "hard to get right," and it is a separate option, not the default.
- Claude Code's subagents, as the author describes them, answer narrow questions and do not write code. This is a deliberate choice.
- The author calls multi-agent collaboration in 2025 "fragile," and expects it to become workable later.

Note: Page 1 is dated 2026.04.22 and page 2 is dated 2025.06.12, so page 1 is the later, revised view.
