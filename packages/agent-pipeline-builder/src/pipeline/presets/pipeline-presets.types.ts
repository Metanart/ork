import type { TAgentPresetByName } from '../../agent/presets/agent-presets.types.js'
import type { TWrittenDocumentKind } from '../../document/kinds/document-kinds.types.js'
import type {
  TPipelineCycleGivenDocument,
  TPipelineCycleGivenDocumentDefinition,
  TPipelineGivenDocument
} from '../scopes/step/documents/pipeline-given-documents.types.js'
import type { TPipelineStepKind } from '../scopes/step/kinds/pipeline-step-kinds.types.js'

export type TPipelineWorkStepPresetDefinition = {
  agentPresetName: string
  /** The kind of the document that the step finishes as its result. */
  resultDocumentKind: TWrittenDocumentKind
}

export type TPipelineReviewStepPresetDefinition = {
  agentPresetName: string
}

export type TPipelineRoundPresetDefinition = {
  steps: {
    work: TPipelineWorkStepPresetDefinition
    review: TPipelineReviewStepPresetDefinition
  }
}

export type TPipelineCyclePresetDefinition = {
  /** A later cycle names the cycle to be given the result of one of its steps. */
  name: string
  /** The results of steps of earlier cycles that every session of the cycle gets after the task, in the order of the list. */
  givenDocuments?: readonly TPipelineCycleGivenDocumentDefinition[]
  round: TPipelineRoundPresetDefinition
}

/** The cycles run in the order of the list, and a cycle starts when the cycle before it has finished its work. */
export type TPipelinePresetDefinition = {
  cycles: readonly TPipelineCyclePresetDefinition[]
}

export type TPipelineResultDocumentKindByStepKind = Readonly<
  Record<TPipelineStepKind, TWrittenDocumentKind>
>

export type TPipelineStepPreset = {
  agentPresetName: string
  resultDocumentKind: TWrittenDocumentKind
  /** The documents that a session of the step gets, in the order of the list. */
  givenDocuments: readonly TPipelineGivenDocument[]
}

/** The steps of a round run in the order of the step kinds. */
export type TPipelineRoundPreset = {
  steps: Readonly<Record<TPipelineStepKind, TPipelineStepPreset>>
}

export type TPipelineCyclePreset = {
  name: string
  round: TPipelineRoundPreset
}

export type TPipelinePreset = {
  cycles: readonly TPipelineCyclePreset[]
}

export type TPipelineCyclePresetBuildParameters = {
  cycleDefinition: TPipelineCyclePresetDefinition
  earlierCycleDefinitions: readonly TPipelineCyclePresetDefinition[]
  agentPresetByName: TAgentPresetByName
}

export type TPipelineStepPresetBuildParameters = {
  cycleName: string
  stepKind: TPipelineStepKind
  agentPresetName: string
  resultDocumentKindByStepKind: TPipelineResultDocumentKindByStepKind
  cycleGivenDocuments: readonly TPipelineCycleGivenDocument[]
  agentPresetByName: TAgentPresetByName
}
