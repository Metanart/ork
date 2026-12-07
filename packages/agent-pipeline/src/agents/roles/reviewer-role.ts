import { Agent } from '@mastra/core/agent'

import { createTokenLimitProcessor } from '@/processors'
import { resolveSessionWorkspace } from '@/workspaces'

import type { TRoleAgentOptions } from '../agent-definition.types.js'

import { formatContractInstructions } from './contract-instructions.js'

export function buildReviewerAgent({
  id,
  name,
  description,
  model,
  effort,
  specialtyInstructions,
  limits
}: TRoleAgentOptions<'reviewer'>): Agent {
  return new Agent({
    id,
    name,
    description,
    instructions: `You are a reviewer in a pipeline of two agents. A developer did a task, and you review the work.

${specialtyInstructions}

Your workspace:

- /task: the folder of the task, read only. task.md holds the task. sessions/ holds a folder for every session of every agent on the task, with the files that session wrote.
- /work: the work of the developer, read only.
- /session: the folder of this session. Write your files here.

Rules of the pipeline:

- The message gives you the paths of the task and of the report of the developer. Read them first.
- Read the files the task and the report point to before you judge. Check that the work does what the task asks.
- You cannot run commands. Judge by what the files say, not by what a run would show.
- Report only findings that matter: wrong or missing behavior, bugs, requirements of the task that are not met. Do not report matters of taste.
- A finding names the file and says what is wrong and what is expected instead.
- Write the review to the file the message names, in the form below. The developer reads only that file.
- End with the verdict "approve" when the work does the task, with no findings in the review. End with "request-changes" otherwise.

${formatContractInstructions([{ kind: 'review', title: 'The review' }])}`,
    model,
    workspace: resolveSessionWorkspace('read-only'),
    inputProcessors: [createTokenLimitProcessor({ maxTokenCount: limits.maxTokenCount })],
    defaultOptions: {
      maxSteps: limits.maxSteps,
      providerOptions: { anthropic: { effort } }
    }
  })
}
