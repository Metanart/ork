import { buildLimitSettings } from '../../shared/limits/build-limit-settings.js'
import { buildRecordFromKeys } from '../../shared/records/build-record-from-keys.js'
import { ESCALATING_STOP_HANDLERS } from '../../shared/stops/escalating-stop-handlers.js'
import type { TCommonStopHandlerSetting } from '../../shared/stops/stop-handlers.types.js'
import { DEFAULT_PIPELINE_ROUND_LIMIT_INSTRUCTIONS } from '../scopes/round/limits/pipeline-round-limit-instructions.js'
import { DEFAULT_PIPELINE_ROUND_LIMIT_MAXIMUMS } from '../scopes/round/limits/pipeline-round-limit-maximums.js'
import { DEFAULT_PIPELINE_ROUND_LIMIT_STOP_EFFECTS } from '../scopes/round/limits/pipeline-round-limit-stop-effects.js'
import { PIPELINE_ROUND_LIMIT_UNIT_BY_LIMIT } from '../scopes/round/limits/pipeline-round-limit-unit-by-limit.js'
import { PIPELINE_ROUND_LIMITS } from '../scopes/round/limits/pipeline-round-limits.js'
import type { TPipelineRoundLimit } from '../scopes/round/limits/pipeline-round-limits.types.js'
import type { TPipelineRoundStopEffect } from '../scopes/round/stops/pipeline-round-stop-effects.types.js'
import { PIPELINE_STEP_KINDS } from '../scopes/step/kinds/pipeline-step-kinds.js'

import { buildPipelineStepPreset } from './build-pipeline-step-preset.js'
import type {
  TPipelineRoundPreset,
  TPipelineRoundPresetBuildParameters
} from './pipeline-presets.types.js'
import { resolvePipelineResultDocumentKindByStepKind } from './resolve-pipeline-result-document-kind-by-step-kind.js'
import { resolvePipelineScopeLimitInstructions } from './resolve-pipeline-scope-limit-instructions.js'
import { resolvePipelineStopHandlers } from './resolve-pipeline-stop-handlers.js'

export function buildPipelineRoundPreset(
  parameters: TPipelineRoundPresetBuildParameters
): TPipelineRoundPreset {
  const {
    cycleName,
    roundDefinition,
    cycleGivenDocuments,
    upperScopeLimitInstructions,
    agentPresetByName
  } = parameters
  const resultDocumentKindByStepKind = resolvePipelineResultDocumentKindByStepKind(roundDefinition)
  const limitSettings = buildLimitSettings<TPipelineRoundLimit, TPipelineRoundStopEffect>({
    limits: PIPELINE_ROUND_LIMITS,
    unitByLimit: PIPELINE_ROUND_LIMIT_UNIT_BY_LIMIT,
    defaultMaximums: DEFAULT_PIPELINE_ROUND_LIMIT_MAXIMUMS,
    defaultStopEffects: DEFAULT_PIPELINE_ROUND_LIMIT_STOP_EFFECTS,
    customMaximums: roundDefinition.limits ?? {},
    customStopEffects: roundDefinition.limitStopEffects ?? {}
  })
  const stepUpperScopeLimitInstructions = [
    ...upperScopeLimitInstructions,
    ...resolvePipelineScopeLimitInstructions<TPipelineRoundLimit>({
      limits: PIPELINE_ROUND_LIMITS,
      limitSettings,
      defaultInstructions: DEFAULT_PIPELINE_ROUND_LIMIT_INSTRUCTIONS
    })
  ]

  return {
    limits: limitSettings,
    stopHandlers: resolvePipelineStopHandlers<TCommonStopHandlerSetting>({
      defaultStopHandlers: ESCALATING_STOP_HANDLERS,
      customStopHandlers: roundDefinition.stopHandlers ?? {},
      scopeDetails: { scope: 'round', cycleName }
    }),
    steps: buildRecordFromKeys(PIPELINE_STEP_KINDS, (stepKind) =>
      buildPipelineStepPreset({
        cycleName,
        stepKind,
        stepDefinition: roundDefinition.steps[stepKind],
        resultDocumentKindByStepKind,
        cycleGivenDocuments,
        upperScopeLimitInstructions: stepUpperScopeLimitInstructions,
        agentPresetByName
      })
    )
  }
}
