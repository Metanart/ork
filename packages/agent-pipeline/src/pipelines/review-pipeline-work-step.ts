import type { TPipelineCyclePreset } from '@metanart/agent-pipeline-builder'

import { addPipelineRound } from './add-pipeline-round.js'
import { isPipelineStepFinished } from './is-pipeline-step-finished.js'
import { NOT_FINISHED_ROUND_OUTCOME } from './pipeline-round-outcomes.js'
import type {
  TPipelineRoundOutcome,
  TPipelineRun,
  TPipelineSession,
  TReviewPipelineWorkStepOptions
} from './pipeline-run.types.js'
import { runPipelineStep } from './run-pipeline-step.js'
import { stopPipelineRunAtLimits } from './stop-pipeline-run-at-limits.js'

function hasWorkForReview(
  cyclePreset: TPipelineCyclePreset,
  workSessions: readonly TPipelineSession[]
): boolean {
  const lastWorkSession = workSessions.at(-1)
  return (
    lastWorkSession !== undefined &&
    isPipelineStepFinished('work', cyclePreset.round.steps.work, lastWorkSession)
  )
}

function resolveRoundOutcome(
  cyclePreset: TPipelineCyclePreset,
  reviewSessions: readonly TPipelineSession[]
): TPipelineRoundOutcome {
  const lastReviewSession = reviewSessions.at(-1)
  if (
    lastReviewSession === undefined ||
    lastReviewSession.verdict === null ||
    !isPipelineStepFinished('review', cyclePreset.round.steps.review, lastReviewSession)
  ) {
    return NOT_FINISHED_ROUND_OUTCOME
  }
  return lastReviewSession.verdict
}

export async function reviewPipelineWorkStep({
  pipelineRun,
  cyclePreset,
  workSessions,
  pipelineLimits,
  ...sessionOptions
}: TReviewPipelineWorkStepOptions): Promise<TPipelineRun> {
  const unreviewedRun = addPipelineRound({
    pipelineRun,
    cycleName: cyclePreset.name,
    round: { outcome: NOT_FINISHED_ROUND_OUTCOME, sessions: [...workSessions] }
  })
  if (pipelineRun.stop !== undefined || !hasWorkForReview(cyclePreset, workSessions)) {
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
  const { sessions: reviewSessions, stop } = await runPipelineStep({
    ...sessionOptions,
    pipelineRun,
    cyclePreset,
    pipelineLimits,
    stepKind: 'review',
    currentRoundSessions: workSessions
  })
  const reviewedRun = addPipelineRound({
    pipelineRun,
    cycleName: cyclePreset.name,
    round: {
      outcome: resolveRoundOutcome(cyclePreset, reviewSessions),
      sessions: [...workSessions, ...reviewSessions]
    }
  })
  return stop === undefined ? reviewedRun : { ...reviewedRun, stop }
}
