import { openSessionDocuments } from '../documents/open-session-documents.js'
import { readFinishedDocumentKinds } from '../documents/read-finished-document-kinds.js'
import { openGivenDocuments } from '../given-documents/open-given-documents.js'
import { readSessionVerdict } from '../verdict/read-session-verdict.js'

import { createAgentStepNoticeProcessor } from './create-agent-step-notice-processor.js'
import { planAgentSteps } from './plan-agent-steps.js'
import type { TAgentSessionOutcome, TRunAgentSessionOptions } from './session.types.js'
import { createSessionRequestContext } from './session-request-context.js'

const STEP_LIMIT_FINISH_REASON = 'tool-calls'

export async function runAgentSession({
  agent,
  agentPreset,
  documentKindPresetByKind,
  task,
  sessionDirectory,
  workDirectory,
  givenDocumentPaths = []
}: TRunAgentSessionOptions): Promise<TAgentSessionOutcome> {
  const { writtenDocumentKinds, session } = agentPreset
  const { agentStepLimit, agentStepAllowance, notices } = planAgentSteps(session)
  await openGivenDocuments({ sessionDirectory, givenDocumentPaths })
  await openSessionDocuments({ sessionDirectory, writtenDocumentKinds, documentKindPresetByKind })
  const answer = await agent.generate(task, {
    requestContext: createSessionRequestContext({
      sessionDirectory,
      ...(workDirectory === undefined ? {} : { workDirectory })
    }),
    maxSteps: agentStepAllowance,
    inputProcessors: [createAgentStepNoticeProcessor(notices)]
  })
  const isStoppedByStepLimit =
    answer.steps.length > agentStepLimit || answer.finishReason === STEP_LIMIT_FINISH_REASON
  return {
    endReason: isStoppedByStepLimit ? 'agent-step-limit' : 'agent-ended',
    finishedDocumentKinds: await readFinishedDocumentKinds({
      sessionDirectory,
      writtenDocumentKinds
    }),
    verdict: await readSessionVerdict(sessionDirectory),
    agentStepCount: answer.steps.length,
    inputTokenCount: answer.totalUsage.inputTokens ?? 0,
    outputTokenCount: answer.totalUsage.outputTokens ?? 0,
    cachedInputTokenCount: answer.totalUsage.cachedInputTokens ?? 0,
    totalTokenCount: answer.totalUsage.totalTokens ?? 0
  }
}
