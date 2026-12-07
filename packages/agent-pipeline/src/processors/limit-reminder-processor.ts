import type { InputProcessor } from '@mastra/core/processors'

interface ILimitReminderProcessorOptions {
  readonly reminderStepNumber: number
  readonly reminderTokenCount: number
  readonly reminder: string
}

export function createLimitReminderProcessor({
  reminderStepNumber,
  reminderTokenCount,
  reminder
}: ILimitReminderProcessorOptions): InputProcessor {
  function isReminderDue(stepNumber: number, usedTokenCount: number): boolean {
    return stepNumber >= reminderStepNumber || usedTokenCount >= reminderTokenCount
  }

  return {
    id: 'limit-reminder',
    processInputStep: async ({ stepNumber, steps, sendSignal }) => {
      const tokenCounts = steps.map((step) => step.usage.totalTokens ?? 0)
      const usedTokenCount = tokenCounts.reduce((sum, tokenCount) => sum + tokenCount, 0)
      const previousTokenCount = usedTokenCount - (tokenCounts.at(-1) ?? 0)
      const wasReminderDue = stepNumber > 0 && isReminderDue(stepNumber - 1, previousTokenCount)
      if (wasReminderDue || !isReminderDue(stepNumber, usedTokenCount)) {
        return
      }
      await sendSignal?.({
        type: 'reactive',
        contents: reminder,
        attributes: { reason: 'limit-reminder' }
      })
    }
  }
}
