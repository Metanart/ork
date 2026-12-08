# 0025. Agent documents are typed by the question they answer

- Status: accepted
- Date: 2026-12-08

## Context

Agents of the pipeline hand their work to each other and to people through documents. The package knows three of them, `report`, `handover` and `review`, as contract files with a file name, a size limit and sections. Roles to come (architect, manager, planner, QA, debugger, triage) write and read other documents, and people give agents documents of their own.

## Options considered

- **One kind for each role's output.** Two roles with the same output would get two kinds, and every new role would add one.
- **Keep `review` for the judgement of another's work.** Bugs collected from monitoring answer the same question about a running system and would need a kind of their own.
- **Make "auxiliary" a kind.** The same data-flow trace is the result when a person asked for it and an auxiliary document when a developer needs it.

## Decision

- **A kind is the question a document answers for its reader.** One question, one kind, whoever writes it.
- **The kinds:**
  - `task`: what is to be done and how to tell it is done;
  - `plan`: the order, priority and dependencies of tasks, without repeating their content;
  - `analysis`: how it works now;
  - `design`: how it is to work;
  - `diagnosis`: why it is broken;
  - `report`: what was done and why;
  - `handover`: how to go on with unfinished work;
  - `findings`: what is wrong, in someone's work or in a running system;
  - `reference`: a document given from outside, with no form.
- **A kind is described by `kind`, `description`, and an optional `form` (sections and a size limit) and `unfinishedGuidance`.** `kind` is the discriminator of the description.
- **Not part of a kind:**
  - the origin, a person or an agent: it belongs to a document;
  - whether a document is auxiliary: the workflow decides it;
  - the file location: see [0029](0029-agents-know-their-documents.md).
- A task from a GitHub issue and a task from a planner are one kind.

## Consequences

- New roles reuse kinds; a new kind is needed only for a new question.
- `review` becomes `findings`; the file name leaves the description of a kind.
- A `reference` and a `task` from an issue cannot be held to a form.

## Reopen if

Not recorded.
