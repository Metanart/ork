# 0022. The delivery manager does not deliver without a delivery policy

- Status: accepted
- Date: 2026-12-04

## Context

[0020](0020-pipeline-composed-from-task-labels.md) made the full pipeline the default when the delivery manager finds no delivery policy. A project created from ork has the policy, so the default applies only where the agents are used in a project that never adopted the policy.

## Options considered

- **The full pipeline without a policy**, as 0020 decided. It runs every check, including an architectural review, for the smallest task.
- **The floor and the steps the caller asks for**, as before 0020. The depth of the checks would again depend on the caller and not on an assessment of the task.

## Decision

- Without a delivery policy of the project, the delivery manager does not deliver. It stops before any agent runs and reports that the policy is missing.
- The owner's reason: work whose pipeline cannot be derived from an assessment is not delivered, in the same way as an issue that lacks its labels.

## Consequences

- The delivery manager works only in a project that defines a delivery policy. A project that uses the agents without the policy has to adopt it first.

## Reopen if

Not recorded.
