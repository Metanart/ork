import type { ProcessInputStepArgs } from '@mastra/core/processors'
import type { LLMStepResult } from '@mastra/core/stream'

import type { TAgentStep } from './session.types.js'

export function readAgentStepsOfStepResults(
  stepResults: ProcessInputStepArgs['steps']
): TAgentStep[] {
  return stepResults.map(({ toolCalls, usage }) => ({
    toolCalls: toolCalls.map(({ toolName, input }) => ({ toolName, input })),
    totalTokenCount: usage.totalTokens ?? 0
  }))
}

export function readAgentStepsOfAnswer(answerSteps: readonly LLMStepResult[]): TAgentStep[] {
  return answerSteps.map(({ toolCalls, usage }) => ({
    toolCalls: toolCalls.map(({ payload }) => ({
      toolName: payload.toolName,
      input: payload.args
    })),
    totalTokenCount: usage.totalTokens ?? 0
  }))
}
