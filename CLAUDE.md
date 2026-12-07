# ork

## Project stage

The project is an early prototype. Its architecture, its structure and its rules are the current best guess. They change often, in parts or as a whole.

- A rule or an existing structure is not a reason to write worse code. When following one makes the solution worse, say so and propose the better option: what is wrong, what to change and which files it touches.
- A change of structure that the task needs and that stays within the task is part of the task, even when it touches several files. The pull request says what was restructured and why.
- A change of structure that goes beyond the specification, such as a change of a public API, of another module or of a rule, is proposed first and done after the owner's answer.
- An improvement the task does not need is proposed as a unit of work of its own.
- A rule that turns out wrong is changed, not worked around.

## Language

All documents in the project are written in English only.

## Comments and documentation

Do not add comments to code and do not write documentation unless explicitly asked to.

## Commits

Do not add `Co-Authored-By` or any other co-author or attribution lines to commit messages.
