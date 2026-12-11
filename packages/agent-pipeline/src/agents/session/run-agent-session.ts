import { openSessionDocuments } from '../documents/open-session-documents.js'
import { readFinishedDocumentKinds } from '../documents/read-finished-document-kinds.js'
import { openGivenDocuments } from '../given-documents/open-given-documents.js'
import { readSessionVerdict } from '../verdict/read-session-verdict.js'

import type { TAgentSessionOutcome, TRunAgentSessionOptions } from './session.types.js'
import { createSessionRequestContext } from './session-request-context.js'

const NO_AGENT_STEP_LIMIT = Number.MAX_SAFE_INTEGER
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
  const agentStepLimit = session.limits['agent-step-count']?.maximum ?? NO_AGENT_STEP_LIMIT
  await openGivenDocuments({ sessionDirectory, givenDocumentPaths })
  await openSessionDocuments({ sessionDirectory, writtenDocumentKinds, documentKindPresetByKind })
  const answer = await agent.generate(task, {
    requestContext: createSessionRequestContext({
      sessionDirectory,
      ...(workDirectory === undefined ? {} : { workDirectory })
    }),
    maxSteps: agentStepLimit
  })
  return {
    endReason:
      answer.finishReason === STEP_LIMIT_FINISH_REASON ? 'agent-step-limit' : 'agent-ended',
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
