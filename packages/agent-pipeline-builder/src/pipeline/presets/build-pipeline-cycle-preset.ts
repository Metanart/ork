import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import { buildLimitSettings } from '../../shared/limits/build-limit-settings.js'
import { ESCALATING_STOP_HANDLERS } from '../../shared/stops/escalating-stop-handlers.js'
import type { TCommonStopHandlerSetting } from '../../shared/stops/stop-handlers.types.js'
import { DEFAULT_PIPELINE_CYCLE_LIMIT_INSTRUCTIONS } from '../scopes/cycle/limits/pipeline-cycle-limit-instructions.js'
import { DEFAULT_PIPELINE_CYCLE_LIMIT_MAXIMUMS } from '../scopes/cycle/limits/pipeline-cycle-limit-maximums.js'
import { DEFAULT_PIPELINE_CYCLE_LIMIT_STOP_EFFECTS } from '../scopes/cycle/limits/pipeline-cycle-limit-stop-effects.js'
import { PIPELINE_CYCLE_LIMIT_UNIT_BY_LIMIT } from '../scopes/cycle/limits/pipeline-cycle-limit-unit-by-limit.js'
import { PIPELINE_CYCLE_LIMITS } from '../scopes/cycle/limits/pipeline-cycle-limits.js'
import type { TPipelineCycleLimit } from '../scopes/cycle/limits/pipeline-cycle-limits.types.js'
import { PIPELINE_CYCLE_NEXT_ROUND_VERDICTS } from '../scopes/cycle/pipeline-cycle-next-round-verdicts.js'
import type { TPipelineCycleStopEffect } from '../scopes/cycle/stops/pipeline-cycle-stop-effects.types.js'
import { buildPipelineCycleGivenDocumentDescription } from '../scopes/step/documents/pipeline-given-document-descriptions.js'
import type {
  TPipelineCycleGivenDocument,
  TPipelineCycleGivenDocumentDefinition
} from '../scopes/step/documents/pipeline-given-documents.types.js'

import { buildPipelineRoundPreset } from './build-pipeline-round-preset.js'
import type {
  TPipelineCyclePreset,
  TPipelineCyclePresetBuildParameters
} from './pipeline-presets.types.js'
import { resolvePipelineResultDocumentKindByStepKind } from './resolve-pipeline-result-document-kind-by-step-kind.js'
import { resolvePipelineScopeLimitInstructions } from './resolve-pipeline-scope-limit-instructions.js'
import { resolvePipelineStopHandlers } from './resolve-pipeline-stop-handlers.js'

function resolveCycleGivenDocument(
  givenDocumentDefinition: TPipelineCycleGivenDocumentDefinition,
  parameters: TPipelineCyclePresetBuildParameters
): TPipelineCycleGivenDocument {
  const { cycleName, stepKind } = givenDocumentDefinition
  const earlierCycleDefinition = parameters.earlierCycleDefinitions.find(
    (cycleDefinition) => cycleDefinition.name === cycleName
  )

  if (earlierCycleDefinition === undefined) {
    throw new AgentPipelineBuilderError({
      code: 'pipeline-earlier-cycle-not-found',
      message:
        'The cycle is given the result of a step of a cycle that does not come before it: name a cycle that comes earlier in the pipeline.',
      details: { cycleName: parameters.cycleDefinition.name, givenDocumentCycleName: cycleName }
    })
  }

  const documentKind = resolvePipelineResultDocumentKindByStepKind(earlierCycleDefinition.round)[
    stepKind
  ]

  return {
    source: 'cycle',
    cycleName,
    stepKind,
    documentKind,
    description: buildPipelineCycleGivenDocumentDescription({ cycleName, stepKind, documentKind })
  }
}

export function buildPipelineCyclePreset(
  parameters: TPipelineCyclePresetBuildParameters
): TPipelineCyclePreset {
  const { cycleDefinition, upperScopeLimitInstructions, agentPresetByName } = parameters
  const cycleGivenDocuments = (cycleDefinition.givenDocuments ?? []).map(
    (givenDocumentDefinition) => resolveCycleGivenDocument(givenDocumentDefinition, parameters)
  )
  const limitSettings = buildLimitSettings<TPipelineCycleLimit, TPipelineCycleStopEffect>({
    limits: PIPELINE_CYCLE_LIMITS,
    unitByLimit: PIPELINE_CYCLE_LIMIT_UNIT_BY_LIMIT,
    defaultMaximums: DEFAULT_PIPELINE_CYCLE_LIMIT_MAXIMUMS,
    defaultStopEffects: DEFAULT_PIPELINE_CYCLE_LIMIT_STOP_EFFECTS,
    customMaximums: cycleDefinition.limits ?? {},
    customStopEffects: cycleDefinition.limitStopEffects ?? {}
  })

  return {
    name: cycleDefinition.name,
    limits: limitSettings,
    nextRoundVerdicts: PIPELINE_CYCLE_NEXT_ROUND_VERDICTS,
    stopHandlers: resolvePipelineStopHandlers<TCommonStopHandlerSetting>({
      defaultStopHandlers: ESCALATING_STOP_HANDLERS,
      customStopHandlers: cycleDefinition.stopHandlers ?? {},
      scopeDetails: { scope: 'cycle', cycleName: cycleDefinition.name }
    }),
    round: buildPipelineRoundPreset({
      cycleName: cycleDefinition.name,
      roundDefinition: cycleDefinition.round,
      cycleGivenDocuments,
      upperScopeLimitInstructions: [
        ...upperScopeLimitInstructions,
        ...resolvePipelineScopeLimitInstructions<TPipelineCycleLimit>({
          limits: PIPELINE_CYCLE_LIMITS,
          limitSettings,
          defaultInstructions: DEFAULT_PIPELINE_CYCLE_LIMIT_INSTRUCTIONS
        })
      ],
      agentPresetByName
    })
  }
}
