# 0024. The delivery removes a stale approval of the owner but never adds one

- Status: accepted
- Date: 2026-12-04

## Context

[0023](0023-delivery-manager-is-a-skill.md) says that the delivery skill never adds or removes the `owner:` labels.

`CLAUDE.md`, "Owner's decisions", gives the agent two removals:

- **A stale approval.** An approval covers one version. When the specification, the delivery level (other than by lowering it) or the code of the pull request changed after `owner:approved` was added, the agent removes the label and waits.
- **After a rework.** The agent removes `owner:approved` and `owner:rework` once the rework is done.

The delivery of #93 stopped on this conflict. The code review found that the skill, as 0023 describes it, could merge a pull request with `delivery:pr-review` on an `owner:approved` label added before the last push. The ruleset of the main branch requires no approving review, so nothing outside the skill stops that merge.

## Options considered

- **Keep 0023 and let the owner remove stale approvals.** `CLAUDE.md` would change, and the skill would still have to refuse a merge on an approval older than the last push and ask the owner. An approval that nobody removes stays on the issue and on the pull request, and looks valid.

## Decision

- **The delivery never adds an `owner:` label.**
- **It removes them in the two cases `CLAUDE.md` gives:**
  - a stale `owner:approved`;
  - `owner:approved` and `owner:rework` after a rework.
- **The approval is checked before the merge.** Before it merges a pull request whose delivery level needs the owner's approval, the delivery checks that `owner:approved` on the pull request was added after the last push to it. Otherwise it removes the label and waits.
- This supersedes the sentence of [0023](0023-delivery-manager-is-a-skill.md) "The skill never adds or removes them". The rest of 0023 holds.

## Consequences

- An approval always refers to the code it was given for. A push after the approval makes the owner approve again.
- The rule that agents never add `owner:` labels is unchanged.

## Reopen if

Not recorded.
