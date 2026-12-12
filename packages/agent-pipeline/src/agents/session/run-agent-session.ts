import { openSessionDocuments } from '../documents/open-session-documents.js'
import { readFinishedDocumentKinds } from '../documents/read-finished-document-kinds.js'
import { openGivenDocuments } from '../given-documents/open-given-documents.js'
import { buildSessionInstructions } from '../instructions/build-session-instructions.js'
import { readSessionVerdict } from '../verdict/read-session-verdict.js'

import { findAgentSessionEnd } from './agent-session-limits.js'
import { createAgentStepClock } from './agent-step-clock.js'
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
  givenDocumentInstructions,
  limitInstructions = [],
  tokenAllowance,
  deadline
}: TRunAgentSessionOptions): Promise<TAgentSessionOutcome> {
  const { writtenDocumentKinds, session } = agentPreset
  const agentStepPlan = planAgentSteps(session, { tokenAllowance, deadline }, Date.now())
  const agentStepClock = createAgentStepClock()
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
    inputProcessors: [createAgentSessionLimitProcessor(agentStepPlan, agentStepClock)],
    system: buildSessionInstructions({
      givenDocuments,
      ...(givenDocumentInstructions === undefined ? {} : { givenDocumentInstructions }),
      limitInstructions
    })
  })
  const answerSteps = readAgentStepsOfAnswer(answer.steps)
  const sessionEnd = findAgentSessionEnd(
    agentStepPlan,
    answerSteps,
    agentStepClock.recordFinishTimes(answerSteps.length)
  )
  return {
    endReason: sessionEnd?.endReason ?? 'agent-ended',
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
