# 0016. Packages are versioned with changesets and published to GitHub Packages

- Status: accepted
- Date: 2026-12-03

## Context

The reusable packages of ork, `kernel`, `browser-testing`, `eslint-config` and `tsconfig`, have to be installed by the projects of the owner. Changesets were set up earlier only as a provision.

## Options considered

Not recorded.

## Decision

- The registry is GitHub Packages. The packages are published under the scope `@metanart`, and a project created from ork changes the scope to its own owner.
- Versions, changelogs and tags come from changesets. A pull request that changes a published package carries a changeset.
- The `Release` workflow runs on every push to `main`:
  - while changesets are pending, it creates or updates a Version PR with the new versions and changelogs;
  - when the owner merges the Version PR, it publishes the packages whose version is not in the registry yet and pushes a git tag per package, such as `@metanart/kernel@0.1.0`.
- No GitHub Release is created per package. A release of the whole project is made manually when needed.
- The Version PR and the tags are created with the repository secret `CHANGESET_TOKEN`, a fine-grained token with Contents and Pull requests write on this repository only, because a pull request created with the built-in `GITHUB_TOKEN` does not start the required `Checks`. Publishing uses the built-in `GITHUB_TOKEN` with the `packages: write` permission.
- The packages are built in a step of their own, before the step that holds the tokens. The third-party actions of the workflow are pinned to a commit SHA, and the job uses no dependency cache.
- The commit message and the title of the Version PR are `chore: Version packages`, so they pass commitlint.
- `database` and `design-system` stay private until they have `exports` and `files`.

## Consequences

- Installing a package from GitHub Packages needs authentication, even from a public repository.
- A version is published only through a merged Version PR, so the owner decides when to publish.
- The first publication also publishes the packages that have no changeset yet at their current version `0.0.0`.
- The branch `changeset-release/main` does not match the branch name check of the git hooks. The check does not fire, because `changesets/action` commits and pushes tags through the GitHub API, not with git. If it is switched to the git CLI, the hooks reject the branch.
- Delivering ork improvements to projects already created from it stays a non-goal.

## Reopen if

- The packages are to be published to another registry.
- A release per package is needed on GitHub.
