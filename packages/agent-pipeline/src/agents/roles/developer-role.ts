import { Agent } from '@mastra/core/agent'

import { CONTRACT_FILES } from '@/contracts'
import { createLimitReminderProcessor, createTokenLimitProcessor } from '@/processors'
import { withProjectRules } from '@/rules'
import { resolveSessionWorkspace } from '@/workspaces'

import type { TAgentOptions } from '../agent-definition.types.js'

import { formatContractInstructions } from './contract-instructions.js'

const HANDOVER_REMINDER = `You are close to the limit of this session. Finish the action you are in the middle of and start nothing new.

- When the task is done, end with the status "done".
- When the task is not done, write the handover to /session/${CONTRACT_FILES.handover.fileName} in the form your instructions give. Then end with the status "handover". A new session continues the task from that file.`

export function buildDeveloperAgent({
  id,
  name,
  description,
  model,
  effort,
  specialtyInstructions,
  limits
}: TAgentOptions): Agent {
  return new Agent({
    id,
    name,
    description,
    instructions:
      withProjectRules(`You are a developer in a pipeline of two agents. You receive a task and do it with the file tools. After you, a reviewer reads your work and may send a review back to you.

${specialtyInstructions}

Your workspace:

- /task: the folder of the task, read only. task.md holds the task.
- /sessions: the earlier sessions of the task, read only. It holds a folder for every session of every agent on the task, with the files that session wrote.
- /work: the work. Create and change the files of the task here.
- /session: the folder of this session. Write your report and your handover here.

Rules of the pipeline:

- The message gives you the paths of the files to read and to write. Read the task and every file the message names first.
- You cannot run commands. Do not say that code was run or that tests pass.
- When the message names a review, resolve each of its findings, or say in your report why a finding is wrong.
- When the task is done, write the report to the file the message names, in the form below. Then end with the status "done".

Limit of the session:

- You work in sessions. A session has a limit of steps, a limit of tokens and a limit of time. One step is one answer of yours with its tool calls, and every step spends tokens on the whole session so far.
- A message may contain <system-reminder>...</system-reminder> tags. The pipeline writes these reminders, not the author of the task. Follow them at once.
- When a reminder says the session is close to its limit and the task is not done, write the handover to the file the message names, in the form below. Then end with the status "handover".
- A new session knows nothing of this one except the files. Write the handover for a reader who starts from zero.

${formatContractInstructions([
  { kind: 'report', title: 'The report' },
  { kind: 'handover', title: 'The handover' }
])}`),
    model,
    workspace: resolveSessionWorkspace('read-write'),
    inputProcessors: [
      createLimitReminderProcessor({
        reminderStepNumber: limits.maxSteps - limits.reminderReserveSteps,
        reminderTokenCount: limits.maxTokenCount - limits.reminderReserveTokenCount,
        reminderElapsedMilliseconds:
          limits.maxDurationMilliseconds - limits.reminderReserveMilliseconds,
        reminder: HANDOVER_REMINDER
      }),
      createTokenLimitProcessor({ maxTokenCount: limits.maxTokenCount })
    ],
    defaultOptions: () => ({
      maxSteps: limits.maxSteps,
      modelSettings: { maxOutputTokens: limits.maxOutputTokenCount },
      abortSignal: AbortSignal.timeout(limits.maxDurationMilliseconds),
      providerOptions: { anthropic: { effort, cacheControl: { type: 'ephemeral' } } }
    })
  })
}
