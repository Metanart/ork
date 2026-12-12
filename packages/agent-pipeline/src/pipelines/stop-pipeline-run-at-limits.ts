import type {
  TPipelineLimitUsageCounter,
  TPipelineRun,
  TPipelineSession,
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

function listPipelineSessions({ cycles }: TPipelineRun): TPipelineSession[] {
  return cycles.flatMap(({ rounds }) => rounds).flatMap(({ sessions }) => sessions)
}

function countSpentPipelineTokens(pipelineRun: TPipelineRun): number {
  return listPipelineSessions(pipelineRun).reduce(
    (spentTokenCount, { totalTokenCount }) => spentTokenCount + totalTokenCount,
    0
  )
}

function countStartedPipelineSteps(pipelineRun: TPipelineRun): number {
  return listPipelineSessions(pipelineRun).length
}

const PIPELINE_LIMIT_USAGE_COUNTERS = [
  { limit: 'token-count', countUsage: countSpentPipelineTokens },
  { limit: 'pipeline-step-count', countUsage: countStartedPipelineSteps }
] as const satisfies readonly TPipelineLimitUsageCounter[]

function isStartingScopeWithheld(
  stopEffect: TPipelineStopEffect,
  startingScope: TPipelineStartingScope
): boolean {
  const withheldStartingScopes: readonly TPipelineStartingScope[] =
    STARTING_SCOPES_WITHHELD_BY_STOP_EFFECT[stopEffect]
  return withheldStartingScopes.includes(startingScope)
}

export function stopPipelineRunAtLimits({
  pipelineRun,
  pipelineLimits,
  startingScope
}: TStopPipelineRunAtLimitsOptions): TPipelineRun | undefined {
  const stoppingCounter = PIPELINE_LIMIT_USAGE_COUNTERS.find(({ limit, countUsage }) => {
    const limitSetting = pipelineLimits[limit]
    return (
      limitSetting !== null &&
      countUsage(pipelineRun) >= limitSetting.maximum &&
      isStartingScopeWithheld(limitSetting.stopEffect, startingScope)
    )
  })
  if (stoppingCounter === undefined) {
    return undefined
  }
  return { ...pipelineRun, stop: { scope: 'pipeline', limit: stoppingCounter.limit } }
}
