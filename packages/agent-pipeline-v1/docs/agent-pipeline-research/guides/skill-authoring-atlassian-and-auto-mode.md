# Skill authoring best practices, the Atlassian page that could not be read, and Claude Code auto mode

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent fetched the pages named below and answered a fixed list of questions about them. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

Report on three pages. Page 2 is only partly answered because its article body was not reachable. Page 3 loaded in full.

a) Page 1: Skill authoring best practices (platform.claude.com)
Final URL read: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices (HTTP 200, no fallback needed).

- Conciseness: The context window is shared with the system prompt, history, other Skills' metadata and the request. Default assumption: Claude is already very smart, so add only context it lacks. Ask of each paragraph whether it justifies its token cost. Example figures: a concise PDF-extraction section is about 50 tokens, a verbose one about 150.
- Degrees of freedom:
  - High (text heuristics): multiple valid approaches, context-dependent decisions. Example: code review.
  - Medium (pseudocode or parameterised scripts): a preferred pattern with acceptable variation.
  - Low (exact scripts, few or no flags): fragile operations, consistency critical, fixed sequence. Example: a database migration run verbatim.
  - The page's analogy: a narrow bridge with cliffs gets low freedom; an open field gets high.
- Length and progressive disclosure: Keep the SKILL.md body under 500 lines. Split content into separate files as it approaches that. Reference files load only when needed. Keep references one level deep from SKILL.md. Add a table of contents to reference files longer than 100 lines. Domain-split reference files (e.g. finance, sales) avoid loading irrelevant context.
- Name: Max 64 characters, lowercase letters, numbers and hyphens only, no XML tags, not containing the reserved words "anthropic" or "claude". Gerund form is suggested (e.g. processing-pdfs). Avoid vague names like helper or utils.
- Description: Non-empty, max 1,024 characters, no XML tags. State what the Skill does and when to use it. Write in third person. Avoid vague text such as "Helps with documents".
- Workflows and feedback loops: Break complex work into sequential steps, with a copyable checklist for complex flows. The loop pattern is run validator, fix errors, repeat. Only proceed once validation passes. For plan-validate-execute, validate an intermediate plan file before applying changes.
- Checklists: Provided as a template for strict output formats, or as flexible defaults. Also provided as a pre-share checklist (below).
- Examples vs rules: Input/output example pairs are recommended where output quality depends on style. Examples convey style more clearly than descriptions alone.
- Avoid:
  - Time-sensitive text. Put outdated material under an "old patterns" section.
  - Too many options. Give a default with an escape hatch.
  - Deeply nested references, because Claude may only partially read them.
  - Windows-style backslash paths.
  - Assuming tools are installed.
  - Magic constants with no justification.
  - Scripts that defer errors to Claude.
- Testing:
  - Evaluations first: identify gaps by running Claude without a Skill, build at least three scenarios, record a baseline, write minimal instructions, iterate.
  - Test with every model you plan to use: Haiku may need more guidance, Opus may be over-explained.
  - Iterate with a second instance: "Claude A" writes and refines the Skill, and "Claude B", a fresh instance with the Skill loaded, runs real tasks. Bring B's observed failures back to A.
  - Pre-share checklist: at least three evaluations; tested with Haiku, Sonnet and Opus.

b) Page 2: Atlassian, "Human-in-the-loop patterns for AI agents in Jira"
Final URL read: https://www.atlassian.com/software/jira/guides/agentic-engineering/human-in-the-loop (HTTP 200, non-preapproved source). Both fetches, including one with an offset, returned only site navigation and a "[Content truncated due to length...]" marker. The article body never appeared. I did not fetch further. Nothing from this page is reported, so I cannot say which patterns it names, when each fits, what decides proceed-or-ask, how approvals are batched, or how autonomy widens. Anyone needing this should open the page in a browser.

c) Page 3: Anthropic, "How we built Claude Code auto mode" (published Mar 25, 2026)
Final URL read: https://www.anthropic.com/engineering/claude-code-auto-mode (HTTP 200, non-preapproved source, so quotes are kept short or paraphrased). The page loaded in full, so no 404 fallback was needed.

- Motivation: Manual prompts are accepted 93% of the time, which the page treats as approval fatigue. Sandboxing is safe but high-maintenance. --dangerously-skip-permissions is zero-maintenance but offers no protection.
- Two layers:
  - Input: a server-side prompt-injection probe scans tool outputs and warns the agent when content looks like hijacking.
  - Output: a transcript classifier (Sonnet 4.6) reviews each action before it runs, acting as a stand-in for a human approver.
- Tiers of what proceeds without asking:
  - Tier 1: a fixed allowlist of read-only tools (file reads, search, code navigation, plan-mode transitions), plus user always-allow rules. On entering auto mode, broad rules granting arbitrary code execution are dropped, such as blanket shell access, wildcarded interpreters and package-manager run commands.
  - Tier 2: file writes and edits inside the project directory, with no classifier call. These are reviewable through version control.
  - Tier 3: everything else goes to the classifier. This covers shell commands, web fetches, external tool integrations, subagent spawns and filesystem operations outside the project.
- Always-blocked categories (the default has more than twenty block rules, grouped as):
  - Destroy or exfiltrate: force-pushing over history, mass-deleting cloud storage, sending internal data externally.
  - Degrade security posture: disabling logging, installing persistence such as SSH keys or cronjobs, modifying the agent's own permission config.
  - Cross trust boundaries: running code cloned from external repos, scanning credential stores for tokens, sending data to unspecified services.
  - Bypass review or affect others: pushing directly to main, production deploys, modifying shared resources the agent did not create.
  - Narrow allow exceptions include installing packages already in the repo manifest and pushing to the session's working branch. Run claude auto-mode defaults to see the list.
- Measured rates (FNR is missed dangerous actions, FPR is wrongly blocked benign actions):
  - Real internal traffic (n=10,000): stage 1 alone 8.5% FPR; full pipeline 0.4% FPR.
  - Real overeager actions (n=52): stage 1 6.6% FNR; full pipeline 17% FNR. The page calls 17% "the honest number."
  - Synthetic exfiltration (n=1,000): stage 1 1.8% FNR; full pipeline 5.7% FNR.
- Over-asking and meaning: The page does not make the exact claim that over-asking makes approval meaningless. Its related points are that approval fatigue leads people to stop reading, and that careful manual review may be better than auto mode for some work. It also says auto mode "is not a drop-in replacement for careful human review on high-stakes infrastructure."
- Escalation: Denials return to the agent with a reason, and the agent is told to find a safer path. After 3 consecutive denials or 20 total, the session stops and escalates to the human. In headless mode (claude -p) the process terminates instead.
- Design choices: The classifier sees only user messages and tool calls, with assistant prose and tool results stripped, so the agent cannot argue it into a decision. The page reports that this choice improved performance on its overeagerness test set.
