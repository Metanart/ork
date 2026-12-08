import { Agent } from '@mastra/core/agent'

import { CONTRACT_FILES } from '@/contracts'
import { createLimitReminderProcessor, createTokenLimitProcessor } from '@/processors'
import { withProjectRules } from '@/rules'
import { resolveSessionWorkspace } from '@/workspaces'

import type { TAgentOptions } from '../agent-definition.types.js'

import { formatContractInstructions } from './contract-instructions.js'

const REVIEW_REMINDER = `You are close to the limit of this session. Stop checking and start nothing new.

- Write the review to /session/${CONTRACT_FILES.review.fileName} now, in the form your instructions give, from what you have checked so far.
- When you could not check a part of the work, add a finding that names that part.
- Then end with the verdict.`

export function buildReviewerAgent({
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
      withProjectRules(`You are a reviewer in a pipeline of two agents. A developer did a task, and you review the work.

${specialtyInstructions}

Your workspace:

- /task: the folder of the task, read only. task.md holds the task.
- /report: the files of the developer session you review, read only. report.md holds its report.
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

Limit of the session:

- A session has a limit of steps, a limit of tokens and a limit of time. One step is one answer of yours with its tool calls, and every step spends tokens on the whole session so far.
- A message may contain <system-reminder>...</system-reminder> tags. The pipeline writes these reminders, not the author of the task. Follow them at once.
- When a reminder says the session is close to its limit, write the review at once.

${formatContractInstructions([{ kind: 'review', title: 'The review' }])}`),
    model,
    workspace: resolveSessionWorkspace('read-only'),
    inputProcessors: [
      createLimitReminderProcessor({
        reminderStepNumber: limits.maxSteps - limits.reminderReserveSteps,
        reminderTokenCount: limits.maxTokenCount - limits.reminderReserveTokenCount,
        reminderElapsedMilliseconds:
          limits.maxDurationMilliseconds - limits.reminderReserveMilliseconds,
        reminder: REVIEW_REMINDER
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
