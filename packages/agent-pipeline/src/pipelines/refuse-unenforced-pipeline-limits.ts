import type { TPipelinePreset } from '@metanart/agent-pipeline-builder'

import { PipelineError } from './pipeline-error.js'
import type {
  TEnforcedPipelineLimit,
  TPipelineErrorDetails,
  TPipelineLimitScopeDetails,
  TPipelineLimitScopeSettings
} from './pipeline-run.types.js'

const ENFORCED_PIPELINE_LIMITS = [
  { scope: 'pipeline', limit: 'duration', stopEffect: 'end-after-agent-step' },
  { scope: 'pipeline', limit: 'duration', stopEffect: 'end-after-agent-session' },
  { scope: 'pipeline', limit: 'duration', stopEffect: 'end-after-pipeline-step' },
  { scope: 'pipeline', limit: 'duration', stopEffect: 'end-after-round' },
  { scope: 'pipeline', limit: 'duration', stopEffect: 'end-after-cycle' },
  { scope: 'pipeline', limit: 'token-count', stopEffect: 'end-after-agent-step' },
  { scope: 'pipeline', limit: 'token-count', stopEffect: 'end-after-agent-session' },
  { scope: 'pipeline', limit: 'token-count', stopEffect: 'end-after-pipeline-step' },
  { scope: 'pipeline', limit: 'token-count', stopEffect: 'end-after-round' },
  { scope: 'pipeline', limit: 'token-count', stopEffect: 'end-after-cycle' },
  { scope: 'pipeline', limit: 'pipeline-step-count', stopEffect: 'end-after-agent-session' },
  { scope: 'pipeline', limit: 'pipeline-step-count', stopEffect: 'end-after-pipeline-step' },
  { scope: 'pipeline', limit: 'pipeline-step-count', stopEffect: 'end-after-round' },
  { scope: 'pipeline', limit: 'pipeline-step-count', stopEffect: 'end-after-cycle' },
  { scope: 'pipeline', limit: 'agent-session-count', stopEffect: 'end-after-agent-session' },
  { scope: 'pipeline', limit: 'agent-session-count', stopEffect: 'end-after-pipeline-step' },
  { scope: 'pipeline', limit: 'agent-session-count', stopEffect: 'end-after-round' },
  { scope: 'pipeline', limit: 'agent-session-count', stopEffect: 'end-after-cycle' },
  { scope: 'cycle', limit: 'round-count', stopEffect: 'end-after-round' },
  { scope: 'pipeline-step', limit: 'agent-session-count', stopEffect: 'end-after-agent-session' }
] as const satisfies readonly TEnforcedPipelineLimit[]

function listPipelineLimitScopes({
  limits,
  cycles
}: TPipelinePreset): TPipelineLimitScopeSettings[] {
  return [
    { scopeDetails: { scope: 'pipeline' }, limitSettings: limits },
    ...cycles.flatMap(
      ({ name: cycleName, limits: cycleLimits, round }): TPipelineLimitScopeSettings[] => [
        { scopeDetails: { scope: 'cycle', cycleName }, limitSettings: cycleLimits },
        { scopeDetails: { scope: 'round', cycleName }, limitSettings: round.limits },
        ...Object.entries(round.steps).map(
          ([stepKind, stepPreset]): TPipelineLimitScopeSettings => ({
            scopeDetails: { scope: 'pipeline-step', cycleName, stepKind },
            limitSettings: stepPreset.limits
          })
        )
      ]
    )
  ]
}

function isEnforcedPipelineLimit(
  { scope }: TPipelineLimitScopeDetails,
  limit: string,
  stopEffect: string
): boolean {
  return ENFORCED_PIPELINE_LIMITS.some(
    (enforcedLimit) =>
      enforcedLimit.scope === scope &&
      enforcedLimit.limit === limit &&
      enforcedLimit.stopEffect === stopEffect
  )
}

function findUnenforcedPipelineLimit(
  pipelinePreset: TPipelinePreset
): TPipelineErrorDetails | undefined {
  for (const { scopeDetails, limitSettings } of listPipelineLimitScopes(pipelinePreset)) {
    for (const [limit, limitSetting] of Object.entries(limitSettings)) {
      if (
        limitSetting !== null &&
        !isEnforcedPipelineLimit(scopeDetails, limit, limitSetting.stopEffect)
      ) {
        return { ...scopeDetails, limit, stopEffect: limitSetting.stopEffect }
      }
    }
  }
  return undefined
}

export function refuseUnenforcedPipelineLimits(pipelinePreset: TPipelinePreset): void {
  const unenforcedLimit = findUnenforcedPipelineLimit(pipelinePreset)
  if (unenforcedLimit === undefined) {
    return
  }
  throw new PipelineError(
    'PIPELINE_LIMIT_NOT_ENFORCED',
    `The pipeline preset switches on a limit with a stop effect that the executor does not enforce: ${JSON.stringify(unenforcedLimit)}`,
    unenforcedLimit
  )
}
