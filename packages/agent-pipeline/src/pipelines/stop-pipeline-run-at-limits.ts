import type {
  TCountPipelineLimitUsageOptions,
  TPipelineLimitUsageCounter,
  TPipelineRun,
  TPipelineStartingScope,
  TPipelineStopEffect,
  TStopPipelineRunAtLimitsOptions
} from './pipeline-run.types.js'
import { countPipelineSessionTokens, listPipelineSessions } from './pipeline-run-usage.js'

const STARTING_SCOPES_WITHHELD_BY_STOP_EFFECT = {
  interrupt: ['agent-session', 'pipeline-step', 'round', 'cycle'],
  'end-after-agent-step': ['agent-session', 'pipeline-step', 'round', 'cycle'],
  'end-after-agent-session': ['agent-session', 'pipeline-step', 'round', 'cycle'],
  'end-after-pipeline-step': ['pipeline-step', 'round', 'cycle'],
  'end-after-round': ['round', 'cycle'],
  'end-after-cycle': ['cycle']
} as const satisfies Readonly<Record<TPipelineStopEffect, readonly TPipelineStartingScope[]>>

function measurePipelineDuration({
  pipelineRun,
  currentTime
}: TCountPipelineLimitUsageOptions): number {
  return currentTime - Date.parse(pipelineRun.startedAt)
}

function countSpentPipelineTokens({ pipelineRun }: TCountPipelineLimitUsageOptions): number {
  return countPipelineSessionTokens(listPipelineSessions(pipelineRun))
}

function countStartedPipelineSteps({ pipelineRun }: TCountPipelineLimitUsageOptions): number {
  return pipelineRun.cycles
    .flatMap(({ rounds }) => rounds)
    .reduce(
      (stepCount, { sessions }) =>
        stepCount + new Set(sessions.map(({ stepKind }) => stepKind)).size,
      0
    )
}

function countStartedAgentSessions({ pipelineRun }: TCountPipelineLimitUsageOptions): number {
  return listPipelineSessions(pipelineRun).length
}

const PIPELINE_LIMIT_USAGE_COUNTERS = [
  { limit: 'duration', countUsage: measurePipelineDuration },
  { limit: 'token-count', countUsage: countSpentPipelineTokens },
  { limit: 'pipeline-step-count', countUsage: countStartedPipelineSteps },
  { limit: 'agent-session-count', countUsage: countStartedAgentSessions }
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
  startingScope,
  currentTime
}: TStopPipelineRunAtLimitsOptions): TPipelineRun | undefined {
  const stoppingCounter = PIPELINE_LIMIT_USAGE_COUNTERS.find(({ limit, countUsage }) => {
    const limitSetting = pipelineLimits[limit]
    return (
      limitSetting !== null &&
      countUsage({ pipelineRun, currentTime }) >= limitSetting.maximum &&
      isStartingScopeWithheld(limitSetting.stopEffect, startingScope)
    )
  })
  if (stoppingCounter === undefined) {
    return undefined
  }
  return { ...pipelineRun, stop: { scope: 'pipeline', limit: stoppingCounter.limit } }
}
