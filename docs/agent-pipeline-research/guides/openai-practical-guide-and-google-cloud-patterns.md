# OpenAI "A practical guide to building agents" and Google Cloud "Choose a design pattern for your agentic AI system"

This is the report of a research agent, written on 2026-12-05 and kept as it was written. The agent fetched the pages named below and answered a fixed list of questions about them. "You", "the developer" and "the three-level design" refer to the owner of this project and to the pipeline described in the [README](../README.md) of this folder.

## Page 1: OpenAI, "A practical guide to building agents"

URL read: https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/ (HTTP 200, no fallback needed)
Date: January 15, 2026, shown on the page.

**When to build an agent and single vs. multi-agent**

- An agent is an LLM-driven system that runs a workflow and makes decisions, with tools and guardrails. Chatbots, single-turn LLM calls and classifiers are not agents.
- Good candidates are workflows that resist rules: complex judgment and exceptions (e.g., refund approval), rules that are costly to maintain (e.g., vendor security reviews), and heavy unstructured data (e.g., claims processing).
- Validate the use case first; a deterministic solution may be enough.
- Maximize a single agent's capabilities first. Split into multiple agents when:
  - prompts have many nested if-then-else branches and templates stop scaling;
  - tools overlap or are similar, and clearer tool names, parameters and descriptions do not fix the errors (the page says some systems handle 15+ distinct tools, while others struggle with fewer than 10 overlapping ones);
  - the agent keeps failing to follow complex instructions or picks wrong tools.
- Start small, validate with real users, and grow over time.

**Orchestration patterns**

- Single-agent: one model with tools and instructions runs in a loop. Prompt templates with policy variables are suggested as a way to handle many use cases before going multi-agent.
- Multi-agent, manager pattern: a central manager calls specialist agents as tools and keeps control and the user interaction. Best when only one agent should control the workflow and talk to the user.
- Multi-agent, decentralized pattern: peer agents hand off control to each other. Best for triage, where specialists take over fully. A handoff can optionally return control.
- Loop mechanics: every orchestration needs a run loop with exit conditions. The page names: a final-output tool being invoked, a response with no tool calls, errors, or a maximum number of turns.
- The page does not describe a review-and-critique or evaluator pattern, and gives no iteration caps beyond the turn limit mentioned above.
- Frameworks: it contrasts declarative graph frameworks with code-first control flow, and favours the latter for dynamic workflows.

**Model selection**

- Build the prototype with the most capable model for every task to set a baseline. Then swap in smaller models and see where they still pass.
- Principles: set up evals first; meet the accuracy target with the best models; then cut cost and latency by replacing larger models with smaller ones where possible.
- Simple retrieval or intent classification can go to a small model; harder decisions such as refund approval may need a stronger one.

**Tool design and instructions**

- Three tool types: data (read context), action (write or send), and orchestration (agents as tools).
- Tools should have standardized, well-documented, tested, reusable definitions.
- Instructions: convert existing SOPs, support scripts or policy documents into numbered routines. Each step should map to one explicit action or output. Break dense material into smaller steps. Cover edge cases with explicit branches, such as what to do when information is missing.
- The page suggests using a strong model to generate instructions from a help-centre document, and gives a sample prompt.

**Guardrails, human-in-the-loop, evaluation**

- Layered guardrails: relevance classifier, safety classifier (jailbreaks and prompt injection), PII filter, moderation, tool safeguards, rules-based checks (blocklists, length limits, regex), and output validation.
- Tool safeguards: rate each tool low, medium or high risk by read vs. write, reversibility, permissions and financial impact. Use the rating to trigger checks or escalation.
- Build guardrails from identified risks first, focus on data privacy and content safety, and add new guardrails from real failures.
- Input guardrails can run concurrently with the main agent (optimistic execution), and a tripwire raises an exception.
- Human intervention is recommended in two cases: exceeding failure thresholds (retry or action limits) and high-risk actions (irreversible or high-stakes, e.g., large refunds or payments). It is especially important early in deployment.
- Evaluation: set up evals to establish a baseline before changing models. The page does not describe a detailed evaluation method.

**Cost and latency of multi-agent systems**

- The page gives no explicit statement about cost or latency. It only says that multiple agents "can introduce additional complexity and overhead".

## Page 2: Google Cloud Architecture Center, "Choose a design pattern for your agentic AI system"

URL read: https://docs.cloud.google.com/architecture/choose-design-pattern-agentic-ai-system (HTTP 200)
Date: no publication or last-updated date appears in the fetched text.

**When to build an agent and single vs. multi-agent**

- Agents suit open-ended problems that need autonomy, multi-step workflows, real-time external data, and knowledge-intensive tasks.
- Use non-agentic AI for simple, predictable work, such as summarising, translating or classifying, where a single model call suffices.
- Questions to ask: whether the task fits predefined steps or is open-ended; the latency tolerance; the inference budget (including multi-call patterns); and whether high-stakes or subjective decisions need human judgment.
- Start with a single agent and refine its prompt, logic and tool definitions first.
- Move to multi-agent when one agent has several distinct responsibilities, or when performance degrades with more tools or complexity (higher latency, wrong tool choice, failure to finish). Splitting work across specialists improves resilience and performance, and helps with context engineering (isolating context per agent).

**Orchestration patterns and when to use them**

- Single-agent with ReAct: a thought, action and observation loop. It ends when there is a conclusive answer, a preset maximum number of iterations, or an unrecoverable error. The page says a single ReAct agent can be cheaper than a multi-agent system, but loops can add end-to-end latency.
- Sequential: fixed linear order. Use for repeatable pipelines. Lower latency and cost than model-orchestrated flows, but rigid.
- Parallel (concurrent): fan out to independent subagents, then synthesise. Use to cut latency or gather diverse views. Costs more tokens and needs complex merge logic.
- Loop: repeat a subagent sequence until an exit condition, which can be a maximum iteration count or a custom state. The main risk is an infinite loop, which can cause high costs and hangs if the exit condition is wrong or never reached.
- Review and critique (generator and critic): a generator produces output and a critic approves, rejects or returns it with feedback. Use where accuracy or strict constraints matter (e.g., a security-audit critic for code). It adds at least one model call, and each revision cycle adds latency and cost.
- Iterative refinement: a loop that improves a stored result until a quality threshold or a maximum iteration count is reached. Use for complex generation such as code, plans or long documents. Exit conditions such as a quality evaluation or a maximum iteration limit are required to prevent excessive cost.
- Coordinator: a model-driven router decomposes the request and dispatches sub-tasks. Use for structured processes with adaptive routing. It adds model calls, tokens, cost and latency compared with a single agent.
- Hierarchical task decomposition: multi-level coordinators for ambiguous, open-ended research or planning. The page says this has high architectural complexity and many model calls, which significantly increases latency and cost.
- Swarm: all-to-all agent communication with no central supervisor. The page calls it the most complex and costly multi-agent pattern. An explicit exit condition is required (a maximum number of iterations, a time limit, or consensus), because the risk is unproductive loops or failure to converge.
- Human-in-the-loop: a checkpoint pauses execution until a person approves, corrects or supplies input. Use for large financial transactions, sensitive documents or subjective creative feedback. It adds architectural work to build the review interface.

**Model selection**

- The page gives no explicit guidance on which model tier to start with or whether to downgrade.

**Tool design and instruction writing**

- The page says only that each agent needs specific context (documentation, history, links, constraints). It does not give tool design rules. The single-agent section says the system prompt defines the task, persona, operations and conditions for each tool.

**Guardrails, human-in-the-loop, evaluation**

- Security: AI agents create risks that deterministic security may not cover. The page recommends Google Cloud products: Agent Gateway for ingress and egress, Agent Identity for workload-bound, least-privilege access, and Agent Registry for verified tools and subagents.
- Human-in-the-loop as described above.
- Evaluation: the page does not describe evaluation methods.

**Cost and latency (explicit statements)**

- Sequential: can reduce latency and operational costs versus model-orchestrated flows.
- Parallel: lower latency, but higher token consumption and cost.
- Review and critique: increased latency and cost, with each revision cycle accumulating both.
- Loops: each cycle directly increases latency and cost; risk of excessive costs without exit conditions.
- Coordinator: more model calls than a single agent, which increases token throughput, cost and latency.
- Hierarchical: high number of model calls, "significantly" increasing latency and cost.
- Swarm: most complex and costly multi-agent pattern.
- ReAct: multi-step loops can increase end-to-end latency versus a single query.

Final URLs read:

- https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/
- https://docs.cloud.google.com/architecture/choose-design-pattern-agentic-ai-system
