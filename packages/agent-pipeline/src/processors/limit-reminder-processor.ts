import type { InputProcessor } from '@mastra/core/processors'

interface ILimitReminderProcessorOptions {
  readonly reminderStepNumber: number
  readonly reminderTokenCount: number
  readonly reminderElapsedMilliseconds: number
  readonly reminder: string
}

function readStartedAt(state: Record<string, unknown>): number {
  if (typeof state.startedAt === 'number') {
    return state.startedAt
  }
  const startedAt = Date.now()
  state.startedAt = startedAt
  return startedAt
}

export function createLimitReminderProcessor({
  reminderStepNumber,
  reminderTokenCount,
  reminderElapsedMilliseconds,
  reminder
}: ILimitReminderProcessorOptions): InputProcessor {
  return {
    id: 'limit-reminder',
    processInputStep: async ({ stepNumber, steps, state, sendSignal }) => {
      const startedAt = readStartedAt(state)
      if (state.isReminderSent === true) {
        return
      }
      const usedTokenCount = steps.reduce((sum, step) => sum + (step.usage.totalTokens ?? 0), 0)
      const isReminderDue =
        stepNumber >= reminderStepNumber ||
        usedTokenCount >= reminderTokenCount ||
        Date.now() - startedAt >= reminderElapsedMilliseconds
      if (!isReminderDue) {
        return
      }
      state.isReminderSent = true
      await sendSignal?.({
        type: 'reactive',
        contents: reminder,
        attributes: { reason: 'limit-reminder' }
      })
    }
  }
}
