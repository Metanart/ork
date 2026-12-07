import { Agent } from '@mastra/core/agent'

import { HANDOVER_FILE_NAME } from '../handover-file.js'
import { createHandoverReminderProcessor } from '../processors/handover-reminder-processor.js'
import { developerWorkspace } from '../workspaces/developer-workspace.js'

const MAX_STEPS = 30
const HANDOVER_RESERVE_STEPS = 6
const MAX_TOKEN_COUNT = 600_000
const HANDOVER_RESERVE_TOKEN_COUNT = 150_000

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
- End with the status "done" and a short report: what you changed, file by file, and what is left open.

Limit of the session:

- You work in sessions. A session has a limit of steps and a limit of tokens. One step is one answer of yours with its tool calls, and every step spends tokens on the whole session so far.
- A message may contain <system-reminder>...</system-reminder> tags. The pipeline writes these reminders, not the author of the task. Follow them at once.
- When a reminder says the session is close to its limit and the task is not done, write ${HANDOVER_FILE_NAME} in the root of the workspace: what is done, what is in progress, the next steps in order, the open questions. Then end with the status "handover" and a report of what this session did.
- A new session knows nothing of this one except the files in the workspace. Write ${HANDOVER_FILE_NAME} for a reader who starts from zero.`,
    model: 'anthropic/claude-opus-5-5',
    workspace: developerWorkspace,
    inputProcessors: [
      createHandoverReminderProcessor({
        reminderStepNumber: MAX_STEPS - HANDOVER_RESERVE_STEPS,
        reminderTokenCount: MAX_TOKEN_COUNT - HANDOVER_RESERVE_TOKEN_COUNT,
        maxTokenCount: MAX_TOKEN_COUNT
      })
    ],
    defaultOptions: { maxSteps: MAX_STEPS }
  })
}
