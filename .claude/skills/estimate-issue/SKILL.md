---
name: estimate-issue
description: Assesses an issue that exists already, one written by hand or created before the project's delivery policy. Proposes the labels the policy defines to describe the task, each with its reason, and sets them once the user agrees. Use when asked to assess or estimate an issue, or when a delivery did not start because the issue was not assessed.
argument-hint: <issue to assess>
---

Assess an issue that exists already: propose the labels that describe its task, as the project's delivery policy defines them, and set them once the user agrees. Do not rewrite the specification, and do not start the delivery.

## Inputs

Arguments: $ARGUMENTS

The arguments name the issue to assess. If they are empty, take it from the conversation. If it is unclear which issue is meant, ask the user. When several issues are named, assess each of them and show the proposals together.

## Process

1. **Read the policy** the project's instructions point to. If they point to none, or the document does not exist, stop and say so: without a policy there is nothing to assess against.
2. **Read the issue** with its comments and sub-issues through the `gh` CLI, and the labels it carries.
3. **Look at the project** as far as the assessment needs: the code and documents the work will touch, so that the size, the risk and the parts of the project are judged from what is there, not from the wording of the issue. Hand wide searches to a subagent and keep its conclusions.
4. **Propose the labels** the policy defines to describe the task, each with its reason in one line.
   - Do not propose labels the policy says an issue of this kind does not carry.
   - A family that allows exactly one label and that the issue carries more than once counts as not assessed: propose the one label that holds.
   - A label the issue carries already is kept when it holds; when it does not, propose the change with its reason.
   - When the policy says that the size is too large for one unit of work, say so and recommend splitting the work with the `planner` skill. Do not split it yourself.
5. **Show the user the proposal.** Set the labels only after the user agrees. When the user disagrees with a proposed label, set the user's choice.
6. **Record the change.** Follow the project's rule for a change to an issue: leave a comment on the issue that says which labels were set and why.

## Rules

- Change only the labels of the issue and leave a comment. Do not change the body of the issue, code, tests or configuration.
- Never set a label that stands for the user's approval. Remove one only where the policy says that the change you make removes it; otherwise leave it.
- Do not decide for the user. Where the issue leaves the work unclear enough to change a label, say so and ask, or recommend correcting the specification with the `planner` skill.

## Result

Tell the user:

- the issue;
- the labels proposed, each with its reason, and which of them were set;
- any label the policy made you add, change or remove besides those;
- the questions still open, and whether the specification needs correcting first.
