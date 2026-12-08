# 0029. An agent knows the documents it reads and writes, and the workflow only connects agents

- Status: accepted
- Date: 2026-12-08

## Context

Something has to say which documents an agent may read and write, and where each document lies. A workflow that declares every document and every path manages agents in detail and has to change with every new agent.

## Options considered

- **The workflow declares the documents of each session and their paths, and the role limits only what it writes.** Proposed by the agent. The owner rejected it: a workflow orchestrates agents and does not micromanage them.

## Decision

- **A role gives its default set of documents it reads and writes,** in the relation `AGENT_DOCUMENT_KINDS_BY_ROLE`:

  | Role        | Reads                                                                                  | Writes                                        |
  | ----------- | -------------------------------------------------------------------------------------- | --------------------------------------------- |
  | `developer` | `task`, `plan`, `design`, `analysis`, `diagnosis`, `findings`, `handover`, `reference` | `report`, `handover`, `diagnosis`, `analysis` |
  | `reviewer`  | `task`, `report`, `design`, `reference`                                                | `findings`                                    |
  | `architect` | `task`, `analysis`, `diagnosis`, `findings`, `handover`, `reference`                   | `analysis`, `design`, `handover`              |
  | `manager`   | `task`, `plan`, `report`, `findings`, `diagnosis`, `handover`, `reference`             | `plan`, `task`                                |

- **A preset may narrow the set of its role** with an optional `documents: { reads?, writes? }`, the way a specialization depends on the role.
- **Paths follow a convention of the runtime:**
  - one document of a kind: `/session/<kind>.md`;
  - several documents of a kind: the folder `/session/<kind>s/`;
  - documents handed over from others lie where the runtime puts them, and the message names their paths.
- **The workflow only routes:** it sends the documents one agent wrote to another agent that can read them. A route to an agent that cannot read the kind is rejected when the workflow is built.

## Consequences

- An agent's instructions can tell it how to read every kind it reads, such as the "Not covered" section and the unfinished mark.
- A new workflow needs no new declarations of documents.
- No role writes `reference`. The reviewer writes no `handover`: unfinished `findings` with their "Not covered" section serve as one.
- QA, planner, debugger and triage roles are added to `TAgentRole` when they are needed.

## Reopen if

Not recorded.
