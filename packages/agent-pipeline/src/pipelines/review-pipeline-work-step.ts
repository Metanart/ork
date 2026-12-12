import { addPipelineRound } from './add-pipeline-round.js'
import { NOT_FINISHED_ROUND_OUTCOME } from './pipeline-round-outcomes.js'
import type { TPipelineRun, TReviewPipelineWorkStepOptions } from './pipeline-run.types.js'
import { AGENT_ENDED_SESSION_END_REASON } from './pipeline-run-ends.js'
import { runPipelineStepSession } from './run-pipeline-step-session.js'
import { stopPipelineRunAtLimits } from './stop-pipeline-run-at-limits.js'

function hasWorkForReview({ workSession, cyclePreset }: TReviewPipelineWorkStepOptions): boolean {
  const { resultDocumentKind } = cyclePreset.round.steps.work
  return (
    workSession.endReason === AGENT_ENDED_SESSION_END_REASON &&
    workSession.finishedDocuments.some(
      (finishedDocument) => finishedDocument.kind === resultDocumentKind
    )
  )
}

export async function reviewPipelineWorkStep(
  options: TReviewPipelineWorkStepOptions
): Promise<TPipelineRun> {
  const { pipelineRun, cyclePreset, workSession, pipelineLimits, ...sessionOptions } = options
  const unreviewedRun = addPipelineRound({
    pipelineRun,
    cycleName: cyclePreset.name,
    round: { outcome: NOT_FINISHED_ROUND_OUTCOME, sessions: [workSession] }
  })
  if (!hasWorkForReview(options)) {
    return unreviewedRun
  }
  const stoppedRun = stopPipelineRunAtLimits({
    pipelineRun: unreviewedRun,
    pipelineLimits,
    startingScope: 'pipeline-step',
    currentTime: Date.now()
  })
  if (stoppedRun !== undefined) {
    return stoppedRun
  }
  const reviewSession = await runPipelineStepSession({
    ...sessionOptions,
    pipelineRun,
    cyclePreset,
    pipelineLimits,
    stepKind: 'review',
    currentRoundSessions: [workSession]
  })
  return addPipelineRound({
    pipelineRun,
    cycleName: cyclePreset.name,
    round: {
      outcome: reviewSession.verdict ?? NOT_FINISHED_ROUND_OUTCOME,
      sessions: [workSession, reviewSession]
    }
  })
}
