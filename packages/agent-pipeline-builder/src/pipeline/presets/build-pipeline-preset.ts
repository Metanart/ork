import type { TAgentPresetByName } from '../../agent/presets/agent-presets.types.js'
import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import { buildLimitSettings } from '../../shared/limits/build-limit-settings.js'
import { ESCALATING_STOP_HANDLERS } from '../../shared/stops/escalating-stop-handlers.js'
import type { TCommonStopHandlerSetting } from '../../shared/stops/stop-handlers.types.js'
import { DEFAULT_PIPELINE_LIMIT_INSTRUCTIONS } from '../scopes/pipeline/limits/pipeline-limit-instructions.js'
import { DEFAULT_PIPELINE_LIMIT_MAXIMUMS } from '../scopes/pipeline/limits/pipeline-limit-maximums.js'
import { DEFAULT_PIPELINE_LIMIT_STOP_EFFECTS } from '../scopes/pipeline/limits/pipeline-limit-stop-effects.js'
import { PIPELINE_LIMIT_UNIT_BY_LIMIT } from '../scopes/pipeline/limits/pipeline-limit-unit-by-limit.js'
import { PIPELINE_LIMITS } from '../scopes/pipeline/limits/pipeline-limits.js'
import type { TPipelineLimit } from '../scopes/pipeline/limits/pipeline-limits.types.js'
import type { TPipelineStopEffect } from '../scopes/pipeline/stops/pipeline-stop-effects.types.js'

import { buildPipelineCyclePreset } from './build-pipeline-cycle-preset.js'
import type {
  TPipelineCyclePresetDefinition,
  TPipelinePreset,
  TPipelinePresetDefinition
} from './pipeline-presets.types.js'
import { resolvePipelineScopeLimitInstructions } from './resolve-pipeline-scope-limit-instructions.js'
import { resolvePipelineStopHandlers } from './resolve-pipeline-stop-handlers.js'

function assertUniquePipelineCycleNames(
  cycleDefinitions: readonly TPipelineCyclePresetDefinition[]
): void {
  const repeatedCycleDefinition = cycleDefinitions.find(
    (cycleDefinition, cycleIndex) =>
      cycleDefinitions.findIndex(
        (otherCycleDefinition) => otherCycleDefinition.name === cycleDefinition.name
      ) !== cycleIndex
  )

  if (repeatedCycleDefinition !== undefined) {
    throw new AgentPipelineBuilderError({
      code: 'pipeline-cycle-name-repeated',
      message: 'Two cycles of the pipeline have the same name: give each cycle a name of its own.',
      details: { cycleName: repeatedCycleDefinition.name }
    })
  }
}

export function buildPipelinePreset(
  definition: TPipelinePresetDefinition,
  agentPresetByName: TAgentPresetByName
): TPipelinePreset {
  assertUniquePipelineCycleNames(definition.cycles)

  const limitSettings = buildLimitSettings<TPipelineLimit, TPipelineStopEffect>({
    limits: PIPELINE_LIMITS,
    unitByLimit: PIPELINE_LIMIT_UNIT_BY_LIMIT,
    defaultMaximums: DEFAULT_PIPELINE_LIMIT_MAXIMUMS,
    defaultStopEffects: DEFAULT_PIPELINE_LIMIT_STOP_EFFECTS,
    customMaximums: definition.limits ?? {},
    customStopEffects: definition.limitStopEffects ?? {}
  })
  const limitInstructions = resolvePipelineScopeLimitInstructions<TPipelineLimit>({
    limits: PIPELINE_LIMITS,
    limitSettings,
    defaultInstructions: DEFAULT_PIPELINE_LIMIT_INSTRUCTIONS
  })

  return {
    limits: limitSettings,
    stopHandlers: resolvePipelineStopHandlers<TCommonStopHandlerSetting>({
      defaultStopHandlers: ESCALATING_STOP_HANDLERS,
      customStopHandlers: definition.stopHandlers ?? {},
      scopeDetails: { scope: 'pipeline' }
    }),
    cycles: definition.cycles.map((cycleDefinition, cycleIndex) =>
      buildPipelineCyclePreset({
        cycleDefinition,
        earlierCycleDefinitions: definition.cycles.slice(0, cycleIndex),
        upperScopeLimitInstructions: limitInstructions,
        agentPresetByName
      })
    )
  }
}
