import { openSessionDocuments } from '../documents/open-session-documents.js'
import { readFinishedDocumentKinds } from '../documents/read-finished-document-kinds.js'
import { openGivenDocuments } from '../given-documents/open-given-documents.js'
import { buildSessionInstructions } from '../instructions/build-session-instructions.js'
import { readSessionVerdict } from '../verdict/read-session-verdict.js'

import { findAgentSessionStop } from './agent-session-limits.js'
import { createAgentSessionLimitProcessor } from './create-agent-session-limit-processor.js'
import { planAgentSteps } from './plan-agent-steps.js'
import { readAgentStepsOfAnswer } from './read-agent-steps.js'
import type { TAgentSessionOutcome, TRunAgentSessionOptions } from './session.types.js'
import { createSessionRequestContext } from './session-request-context.js'

export async function runAgentSession({
  agent,
  agentPreset,
  documentKindPresetByKind,
  task,
  sessionDirectory,
  workDirectory,
  givenDocuments = [],
  limitInstructions = []
}: TRunAgentSessionOptions): Promise<TAgentSessionOutcome> {
  const { writtenDocumentKinds, session } = agentPreset
  const agentStepPlan = planAgentSteps(session)
  await openGivenDocuments({
    sessionDirectory,
    givenDocumentPaths: givenDocuments.map((givenDocument) => givenDocument.path)
  })
  await openSessionDocuments({ sessionDirectory, writtenDocumentKinds, documentKindPresetByKind })
  const answer = await agent.generate(task, {
    requestContext: createSessionRequestContext({
      sessionDirectory,
      ...(workDirectory === undefined ? {} : { workDirectory })
    }),
    maxSteps: agentStepPlan.agentStepAllowance,
    inputProcessors: [createAgentSessionLimitProcessor(agentStepPlan)],
    system: buildSessionInstructions({ givenDocuments, limitInstructions })
  })
  const sessionStop = findAgentSessionStop(agentStepPlan, readAgentStepsOfAnswer(answer.steps))
  return {
    endReason: sessionStop?.endReason ?? 'agent-ended',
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
