import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import { buildRecordFromKeys } from '../../shared/records/build-record-from-keys.js'
import type {
  TPipelineCycleGivenDocument,
  TPipelineCycleGivenDocumentDefinition
} from '../scopes/step/documents/pipeline-given-documents.types.js'
import { PIPELINE_STEP_KINDS } from '../scopes/step/kinds/pipeline-step-kinds.js'

import { buildPipelineStepPreset } from './build-pipeline-step-preset.js'
import type {
  TPipelineCyclePreset,
  TPipelineCyclePresetBuildParameters
} from './pipeline-presets.types.js'
import { resolvePipelineResultDocumentKindByStepKind } from './resolve-pipeline-result-document-kind-by-step-kind.js'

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

  return {
    source: 'cycle',
    cycleName,
    stepKind,
    documentKind: resolvePipelineResultDocumentKindByStepKind(earlierCycleDefinition.round)[
      stepKind
    ]
  }
}

export function buildPipelineCyclePreset(
  parameters: TPipelineCyclePresetBuildParameters
): TPipelineCyclePreset {
  const { cycleDefinition, agentPresetByName } = parameters
  const cycleGivenDocuments = (cycleDefinition.givenDocuments ?? []).map(
    (givenDocumentDefinition) => resolveCycleGivenDocument(givenDocumentDefinition, parameters)
  )
  const resultDocumentKindByStepKind = resolvePipelineResultDocumentKindByStepKind(
    cycleDefinition.round
  )

  return {
    name: cycleDefinition.name,
    round: {
      steps: buildRecordFromKeys(PIPELINE_STEP_KINDS, (stepKind) =>
        buildPipelineStepPreset({
          cycleName: cycleDefinition.name,
          stepKind,
          agentPresetName: cycleDefinition.round.steps[stepKind].agentPresetName,
          resultDocumentKindByStepKind,
          cycleGivenDocuments,
          agentPresetByName
        })
      )
    }
  }
}
