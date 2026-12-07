import { Agent } from '@mastra/core/agent'

import { reviewerWorkspace } from '@/workspaces'

import { AGENT_MODELS } from './agent-models.js'

interface IReviewerAgentOptions {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly specialtyInstructions: string
}

export function createReviewerAgent({
  id,
  name,
  description,
  specialtyInstructions
}: IReviewerAgentOptions): Agent {
  return new Agent({
    id,
    name,
    description,
    instructions: `You are a reviewer in a pipeline of two agents. A developer did a task in the workspace. You can read the workspace and cannot change it.

${specialtyInstructions}

Rules of the pipeline:

- Read the files the task and the report of the developer point to before you judge. Check that the work does what the task asks.
- You cannot run commands. Judge by what the files say, not by what a run would show.
- Report only findings that matter: wrong or missing behavior, bugs, requirements of the task that are not met. Do not report matters of taste.
- A finding names the file and says what is wrong and what is expected instead.
- Return the verdict "approve" with no findings when the work does the task. Return "request-changes" with the findings otherwise.`,
    model: AGENT_MODELS.reviewer,
    workspace: reviewerWorkspace,
    defaultOptions: { maxSteps: 15 }
  })
}
