import type { TAgentSessionEndReason } from '@/agents'

import { addPipelineRound } from './add-pipeline-round.js'
import { NOT_FINISHED_ROUND_OUTCOME } from './pipeline-round-outcomes.js'
import type {
  TPipelineRound,
  TPipelineRun,
  TReviewPipelineWorkStepOptions
} from './pipeline-run.types.js'
import { runPipelineStepSession } from './run-pipeline-step-session.js'

const AGENT_ENDED_SESSION_END_REASON: TAgentSessionEndReason = 'agent-ended'

async function reviewWorkSession({
  workSession,
  ...options
}: TReviewPipelineWorkStepOptions): Promise<TPipelineRound> {
  const { resultDocumentKind } = options.cyclePreset.round.steps.work
  const hasWorkResult = workSession.finishedDocuments.some(
    (finishedDocument) => finishedDocument.kind === resultDocumentKind
  )
  if (!hasWorkResult || workSession.endReason !== AGENT_ENDED_SESSION_END_REASON) {
    return { outcome: NOT_FINISHED_ROUND_OUTCOME, sessions: [workSession] }
  }
  const reviewSession = await runPipelineStepSession({
    ...options,
    stepKind: 'review',
    currentRoundSessions: [workSession]
  })
  return {
    outcome: reviewSession.verdict ?? NOT_FINISHED_ROUND_OUTCOME,
    sessions: [workSession, reviewSession]
  }
}

export async function reviewPipelineWorkStep(
  options: TReviewPipelineWorkStepOptions
): Promise<TPipelineRun> {
  const { pipelineRun, cyclePreset } = options
  return addPipelineRound({
    pipelineRun,
    cycleName: cyclePreset.name,
    round: await reviewWorkSession(options)
  })
}
