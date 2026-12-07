import type { InputProcessor } from '@mastra/core/processors'

import { HANDOVER_FILE_NAME } from '../handover-file.js'

interface IHandoverReminderProcessorOptions {
  readonly reminderStepNumber: number
  readonly reminderTokenCount: number
  readonly maxTokenCount: number
}

const reminder = `You are close to the limit of this session. Finish the action you are in the middle of and start nothing new.

- When the task is done, end with the status "done".
- When the task is not done, write ${HANDOVER_FILE_NAME} in the root of the workspace: what is done, what is in progress, the next steps in order, the open questions. Then end with the status "handover". A new session continues the task from that file.`

export function createHandoverReminderProcessor({
  reminderStepNumber,
  reminderTokenCount,
  maxTokenCount
}: IHandoverReminderProcessorOptions): InputProcessor {
  function isReminderDue(stepNumber: number, usedTokenCount: number): boolean {
    return stepNumber >= reminderStepNumber || usedTokenCount >= reminderTokenCount
  }

  return {
    id: 'handover-reminder',
    processInputStep: async ({ stepNumber, steps, sendSignal, abort }) => {
      const tokenCounts = steps.map((step) => step.usage.totalTokens ?? 0)
      const usedTokenCount = tokenCounts.reduce((sum, tokenCount) => sum + tokenCount, 0)
      if (usedTokenCount >= maxTokenCount) {
        abort(
          `The session used ${String(usedTokenCount)} tokens and its limit is ${String(maxTokenCount)}`,
          { metadata: { usedTokenCount, maxTokenCount } }
        )
      }
      const previousTokenCount = usedTokenCount - (tokenCounts.at(-1) ?? 0)
      const wasReminderDue = stepNumber > 0 && isReminderDue(stepNumber - 1, previousTokenCount)
      if (wasReminderDue || !isReminderDue(stepNumber, usedTokenCount)) {
        return
      }
      await sendSignal?.({
        type: 'reactive',
        contents: reminder,
        attributes: { reason: 'handover-reminder' }
      })
    }
  }
}
