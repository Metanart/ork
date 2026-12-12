import type {
  TPipelineRun,
  TPipelineStartingScope,
  TPipelineStopEffect,
  TStopPipelineRunAtLimitsOptions
} from './pipeline-run.types.js'

const STARTING_SCOPES_WITHHELD_BY_STOP_EFFECT = {
  interrupt: ['pipeline-step', 'round', 'cycle'],
  'end-after-agent-step': ['pipeline-step', 'round', 'cycle'],
  'end-after-agent-session': ['pipeline-step', 'round', 'cycle'],
  'end-after-pipeline-step': ['pipeline-step', 'round', 'cycle'],
  'end-after-round': ['round', 'cycle'],
  'end-after-cycle': ['cycle']
} as const satisfies Readonly<Record<TPipelineStopEffect, readonly TPipelineStartingScope[]>>

function countStartedPipelineSteps({ cycles }: TPipelineRun): number {
  return cycles.flatMap(({ rounds }) => rounds).flatMap(({ sessions }) => sessions).length
}

export function stopPipelineRunAtLimits({
  pipelineRun,
  pipelineLimits,
  startingScope
}: TStopPipelineRunAtLimitsOptions): TPipelineRun | undefined {
  const stepCountLimit = pipelineLimits['pipeline-step-count']
  if (stepCountLimit === null || countStartedPipelineSteps(pipelineRun) < stepCountLimit.maximum) {
    return undefined
  }
  const withheldStartingScopes: readonly TPipelineStartingScope[] =
    STARTING_SCOPES_WITHHELD_BY_STOP_EFFECT[stepCountLimit.stopEffect]
  if (!withheldStartingScopes.includes(startingScope)) {
    return undefined
  }
  return { ...pipelineRun, stop: { scope: 'pipeline', limit: 'pipeline-step-count' } }
}
