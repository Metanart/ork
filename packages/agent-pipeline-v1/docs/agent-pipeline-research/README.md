# Agent pipeline research

Collected on 2026-12-04 and 2026-12-05.

This folder records what was found about the delivery pipeline of this project and about how others build agent pipelines for development. It was collected before any decision about rebuilding the pipeline. It holds facts with their sources. It holds no decisions and no proposals.

## The question the research serves

The owner works on the project alone and wants a team of agents, so that the owner acts as the customer and the chief architect. The owner described the target as a pipeline of three levels:

- **Level 0, the epic.** One or several agents that plan an epic (its specification, its requirements, its list of tasks), manage its delivery and control the agents below.
- **Level 1, the task.** One or several agents that write the specification of a task of the epic. For a simple task they do the work themselves, alone or with one reviewer. For any other task they manage its delivery and delegate the work to the agents below.
- **Level 2, the roles.** Several agents by role: coder, tester, reviewer and so on, close to the list of agents the repository has today.

The agents of levels 0 and 1 are to take a part of the decisions and of the control over the agents below, so that the owner answers only the key questions about the project, its goals and its architecture.

The pains of the current pipeline that the research looked at: its cost in tokens, the number of review rounds, the heavy process on small tasks, and every question going to the owner.

## Documents

| Document                                   | What it holds                                                                                                                                                  |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [current-pipeline.md](current-pipeline.md) | How agents read the review limits of the `deliver` skill, how many reviews can run, the delivery of issue 93, token usage, and how the sources compare with it |
| [findings.md](findings.md)                 | What the guides and the repositories say, ordered by topic: decision rights, routing by size, review limits, filters, cost, hierarchy, gaps and contradictions |
| [guides.md](guides.md)                     | The list of guides, posts and studies with links, dates and the main point of each                                                                             |
| [repositories.md](repositories.md)         | The list of repositories with stars, activity, the age of their agent files, what reviews say, and the files most worth reading                                |
| [guides/](guides)                          | The reports of the research agents on the guides, one file per report, as written                                                                              |
| [repositories/](repositories)              | The reports of the research agents on the repositories, one file per report, as written                                                                        |

## How the information was collected

- **The project.** The `deliver` skill, the delivery policy, the definitions of the four reviewers and the run records in `docs/runs/` were read directly, at commit `935e5bb`.
- **Token usage.** A script counted the tokens in the session transcripts kept on the owner's machine, per session and per agent.
- **Guides.** Research agents fetched each page and answered a fixed list of questions about it. Their reports are in [guides/](guides).
- **Repositories.** Research agents read each repository through the GitHub API on its default branch on 2026-12-05. Nothing was cloned, installed or run. Their reports are in [repositories/](repositories).
- **Stars and dates.** Read from the GitHub API on 2026-12-05.
- **The age of agent files.** For ten repositories, 12 agent or skill files were sampled from each, and the date of the last commit on each file was read.
- **Reviews of the repositories.** Found by web search. They are blog posts and comments.

## Limits of the research

- **The reports were written by agents.** The key claims were checked against the sources in 14 files, and no difference was found. One claim was not confirmed by that check: the limit of 5 loops in BMAD.
- **Some pages were read only in part.** The remainder came from a summary written by a model, not from the text of the page. Each report marks those parts. This concerns:
  - the Claude Code documentation on subagents (about 40 thousand of 114 thousand characters were read);
  - the Claude Code best practices (about 40 thousand of 52 thousand characters);
  - the Azure Architecture Center page;
  - the papers "A Gated Spec-Driven Workflow", "When Single Agent Is Enough" and "OpenCodeReview".
- **Some sources were not read at all:**
  - the Atlassian page on human-in-the-loop patterns in Jira (only the site navigation loaded);
  - the Inkeep guide on workflow orchestrators (HTTP 404);
  - the content of `ruvnet/ruflo`, `anthropics/skills`, `msitarzewski/agency-agents` and `VoltAgent/awesome-claude-code-subagents` (only their stars, activity and file ages were taken);
  - the files of the twelve factors of `humanlayer/12-factor-agents` (only the README);
  - the AWS guide beyond its introduction;
  - "Building effective agents" by Anthropic has no report in this folder. Its main point in [guides.md](guides.md) comes from search results.
- **The studies from arXiv are preprints.** Each rests on one or two benchmarks.
- **Stars are a weak sign of quality.** Several repositories gained hundreds of thousands of stars within a year.
- **A fresh date on a file is not a review of its content.** In `gstack` and BMAD almost all files changed on the same days, which looks like a bulk commit.
- **Almost no repository measures its agents.** Behavioral evaluations were found in four of them. See [repositories.md](repositories.md).
- **There are no exact token numbers for issue 93.** The transcripts of that delivery are not on the machine.

The research on the repositories and on the second group of guides cost about 1.8 million tokens of the research agents.
