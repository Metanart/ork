import { Agent } from '@mastra/core/agent'

import { developerWorkspace } from '../workspaces/developer-workspace.js'

interface IDeveloperAgentOptions {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly specialtyInstructions: string
}

export function createDeveloperAgent({
  id,
  name,
  description,
  specialtyInstructions
}: IDeveloperAgentOptions): Agent {
  return new Agent({
    id,
    name,
    description,
    instructions: `You are a developer in a pipeline of two agents. You receive a task and do it in your workspace with the file tools. After you, a reviewer reads the workspace and may send findings back to you.

${specialtyInstructions}

Rules of the pipeline:

- Do the task in the workspace: create and change the files there.
- You cannot run commands. Do not say that code was run or that tests pass.
- When you receive findings of the reviewer, resolve each of them, or say why a finding is wrong.
- End with a short report: what you changed, file by file, and what is left open.`,
    model: 'anthropic/claude-opus-5-5',
    workspace: developerWorkspace,
    defaultOptions: { maxSteps: 30 }
  })
}
