# Anthropic: context engineering, writing tools, harnesses for long-running agents, and three harness patterns

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent fetched the pages named below and answered a fixed list of questions about them. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

All four pages fetched successfully (HTTP 200). Pages read:

1. https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
2. https://www.anthropic.com/engineering/writing-tools-for-agents
3. https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
4. https://claude.com/resources/articles/harnessing-claudes-intelligence

Publication dates: (1) Sep 29, 2025. (2) Sep 11, 2025. (3) Nov 26, 2025. (4) April 2, 2026 (byline Lance Martin).

## 1. Effective context engineering for AI agents (Sep 29, 2025)

- System prompts: aim for the "right altitude", between brittle hardcoded if-else logic and vague guidance. Start with a minimal prompt on the best model, then add instructions and examples for failures you actually observe.
- Structure prompts into distinct sections (XML tags or Markdown headers). The page says exact formatting matters less as models improve. Minimal does not mean short.
- Use a few diverse, canonical examples instead of a laundry list of edge-case rules.
- Keep tool sets minimal and non-overlapping. If a human can't say which tool to use, the agent can't either.
- Compaction: summarize near the window limit, keep decisions, unresolved bugs and implementation details, drop redundant tool output. Tune for recall first, then precision. Clearing old tool results is the lightest form.
- Structured note-taking: write notes outside the window (e.g. a NOTES.md or to-do list) and reread them after resets.
- Sub-agents do the deep work and return a condensed summary, which the page says is often 1,000-2,000 tokens. Pick the approach by task: compaction for long back-and-forth, notes for iterative milestones, multi-agent for parallel research.
- Just-in-time retrieval: keep lightweight identifiers (paths, queries, links) and load data with tools when needed. The page recommends a hybrid where some context is loaded up front, and says "do the simplest thing that works."

## 2. Writing effective tools for AI agents (Sep 11, 2025)

- Prototype tools quickly and test them locally (local MCP server or direct API calls). Then run an evaluation with realistic, multi-step tasks that have verifiable outcomes.
- Build a few consolidated tools aimed at high-impact workflows, e.g. a schedule_event tool instead of separate list_users, list_events and create_event tools. Don't wrap every API endpoint.
- Namespace tools by service and resource (e.g. asana_search, jira_search).
- Return high-signal, human-readable fields, not UUIDs. Offer a response_format enum (concise or detailed). The page's example concise response is 72 tokens versus 206 for detailed.
- Cap response size with pagination, filtering and truncation with sensible defaults. The page says Claude Code limits tool responses to 25,000 tokens by default. Make error messages actionable instead of opaque codes.
- Write tool descriptions as you would for a new hire. Use unambiguous parameter names (user_id, not user). Avoid strict verifiers that reject valid formatting variants.
- Eval loop: run each task as a simple while-loop agent, have agents output reasoning and feedback blocks, track runtime, call counts, tokens and errors, use held-out test sets, and feed transcripts back to Claude Code to refine tools.

## 3. Effective harnesses for long-running agents (Nov 26, 2025)

- Two-part harness: an initializer agent on the first session (init.sh, a progress file, an initial git commit, a feature list), then a coding agent on every later session that makes incremental progress and leaves the code clean.
- Feature list: a JSON file of end-to-end features (over 200 in the claude.ai clone example), all initially "passes": false. Coding agents may only flip the passes field. The page says JSON was chosen because models are less likely to clobber it than Markdown.
- Carry state across sessions with a progress file plus git history. Commit with descriptive messages, and use git to revert bad changes.
- Session start routine: run pwd, read the progress file and git log, read the feature list, run init.sh and a basic end-to-end check, then pick one feature. Work on one feature at a time.
- Verification: unit tests and curl alone missed bugs. Browser automation that tests as a human user caught them. The page notes limits, such as being unable to see native alert modals.
- Failure modes seen: one-shotting the whole app, which left half-implemented features undocumented. Declaring the project done early after some features existed. Marking features done without end-to-end testing. Compaction alone did not carry clear handoff instructions.
- The page does not describe tests as the source of truth beyond the feature list. Its open question is whether specialized test, QA or cleanup agents beat one general agent.

## 4. Agent harness design: 3 patterns (Apr 2, 2026)

Harness design patterns:

- Lean on tools the model already knows well, such as bash and a text editor. Skills, programmatic tool calling and the memory tool are built from these. Claude 3.5 Sonnet reached 49% on SWE-bench Verified with only those two tools.
- Let the model orchestrate with code execution, so only code output enters context. The page reports Opus 4.6 filtering its own tool outputs raised BrowseComp accuracy from 45.3% to 61.6%.
- Progressive disclosure through skills: the YAML frontmatter is preloaded and the full skill is read on demand. Context editing removes stale tool results or thinking blocks.
- Subagents isolate work in fresh context windows. A memory folder lets the model persist notes and read them later, and the page reports Sonnet 4.5 accuracy rising from 60.4% to 67.2% on BrowseComp-Plus with one.
- Cache-aware design: static content (system prompt, tools) first and dynamic content last. Add updates as <system-reminder> messages rather than editing the prompt. Don't switch models mid-session (use a subagent for a cheaper model). Changing tools invalidates the cache, so use tool search for dynamic discovery.
- Use dedicated typed tools where there is a security, UX or observability boundary, e.g. to gate hard-to-reverse actions. An edit tool can include a staleness check. A bash tool gives the harness only a command string.

Removing scaffolding as models improve:

- Harness assumptions about what the model can't do go stale. Re-test them at each capability step. The page's guiding question is "what can I stop doing?"
- Example: Sonnet 4.5 wrapped up early as it sensed the context limit ("context anxiety"), so the team added context resets. With Opus 4.5 the behavior was gone, and the resets had become "dead weight" that could bottleneck performance.

Unfetched links on these pages include the harness-design-long-running-apps article, the multi-agent research system article and the Claude Code auto-mode article. Not fetched because they were not required.
