import { buildLimitSettings } from '../../shared/limits/build-limit-settings.js'
import { buildRecordFromKeys } from '../../shared/records/build-record-from-keys.js'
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

export function buildPipelineRoundPreset(
  parameters: TPipelineRoundPresetBuildParameters
): TPipelineRoundPreset {
  const { cycleName, roundDefinition, cycleGivenDocuments, agentPresetByName } = parameters
  const resultDocumentKindByStepKind = resolvePipelineResultDocumentKindByStepKind(roundDefinition)

  return {
    limits: buildLimitSettings<TPipelineRoundLimit, TPipelineRoundStopEffect>({
      limits: PIPELINE_ROUND_LIMITS,
      unitByLimit: PIPELINE_ROUND_LIMIT_UNIT_BY_LIMIT,
      defaultMaximums: DEFAULT_PIPELINE_ROUND_LIMIT_MAXIMUMS,
      defaultStopEffects: DEFAULT_PIPELINE_ROUND_LIMIT_STOP_EFFECTS,
      customMaximums: roundDefinition.limits ?? {},
      customStopEffects: roundDefinition.limitStopEffects ?? {}
    }),
    steps: buildRecordFromKeys(PIPELINE_STEP_KINDS, (stepKind) =>
      buildPipelineStepPreset({
        cycleName,
        stepKind,
        stepDefinition: roundDefinition.steps[stepKind],
        resultDocumentKindByStepKind,
        cycleGivenDocuments,
        agentPresetByName
      })
    )
  }
}
