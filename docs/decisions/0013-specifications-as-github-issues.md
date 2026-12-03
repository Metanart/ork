# 0013. Specifications are kept as GitHub issues, by kind of work

- Status: accepted
- Date: 2026-12-03

## Context

Specifications were first written as files in `docs/epics/`.

## Options considered

- **Files in `docs/epics/`**, the earlier practice. The reason for moving away from it was not recorded.

## Decision

- A unit of work is an issue from the template of its kind; an epic is an issue with its units of work as sub-issues. The kinds, templates, labels and branches are listed in `CLAUDE.md`.
- Issues are created only after the owner approves the draft.
- A change to a specification is an edit of the issue followed by a comment that explains it.

## Consequences

- The process depends on GitHub, which is a given constraint.
- `docs/epics/` keeps the specifications written before this decision until they are moved to issues.

## Reopen if

Not recorded.
