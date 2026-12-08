import type { InputProcessor } from '@mastra/core/processors'

import { listExistingSessionFiles, readFinishedDocumentPaths } from '@/workspaces'

import { formatDocumentPath } from '../documents/format-document-path.js'
import { isStopWarningSent, markStopWarningSent } from '../session/session-stop-warning.js'

import { composeStopWarning } from './compose-stop-warning.js'
import { estimateStepsLeft } from './estimate-steps-left.js'
import type { TSessionUsage, TStopWarningProcessorOptions } from './stop-warning.types.js'

const LAST_STEP_NOTICE = 'This is your last step. Finish and close your documents now.'

function readStartedAt(state: Record<string, unknown>): number {
  if (typeof state.startedAt === 'number') {
    return state.startedAt
  }
  const startedAt = Date.now()
  state.startedAt = startedAt
  return startedAt
}

function isLastStep({ limitRules }: TStopWarningProcessorOptions, usage: TSessionUsage): boolean {
  return limitRules.some(
    (rule) => (estimateStepsLeft(rule, usage) ?? Number.POSITIVE_INFINITY) <= 1
  )
}

export function createStopWarningProcessor(options: TStopWarningProcessorOptions): InputProcessor {
  return {
    id: 'stop-warning',
    processInputStep: async ({ stepNumber, steps, state, requestContext, sendSignal }) => {
      const startedAt = readStartedAt(state)
      const usage: TSessionUsage = {
        stepNumber,
        tokenCount: steps.reduce((sum, step) => sum + (step.usage.totalTokens ?? 0), 0),
        lastStepTokenCount: steps.at(-1)?.usage.totalTokens ?? 0,
        elapsedMilliseconds: Date.now() - startedAt
      }
      if (requestContext !== undefined && !isStopWarningSent(requestContext)) {
        const documentPaths = options.writtenDocumentKinds.map(formatDocumentPath)
        const warning = composeStopWarning({
          ...options,
          usage,
          existingDocumentPaths: await listExistingSessionFiles(requestContext, documentPaths),
          finishedDocumentPaths: readFinishedDocumentPaths(requestContext)
        })
        if (warning !== undefined) {
          markStopWarningSent(requestContext)
          await sendSignal?.({
            type: 'reactive',
            contents: warning,
            attributes: { reason: 'stop-warning' }
          })
        }
      }
      if (state.isLastStepNoticeSent !== true && isLastStep(options, usage)) {
        state.isLastStepNoticeSent = true
        await sendSignal?.({
          type: 'reactive',
          contents: LAST_STEP_NOTICE,
          attributes: { reason: 'last-step' }
        })
      }
    }
  }
}
