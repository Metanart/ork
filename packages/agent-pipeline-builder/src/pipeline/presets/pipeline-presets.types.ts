import type { TAgentPresetByName } from '../../agent/presets/agent-presets.types.js'
import type { TWrittenDocumentKind } from '../../document/kinds/document-kinds.types.js'
import type {
  TPipelineCycleLimitMaximums,
  TPipelineCycleLimitSettings,
  TPipelineCycleLimitStopEffects
} from '../scopes/cycle/limits/pipeline-cycle-limits.types.js'
import type {
  TPipelineLimitMaximums,
  TPipelineLimitSettings,
  TPipelineLimitStopEffects
} from '../scopes/pipeline/limits/pipeline-limits.types.js'
import type {
  TPipelineRoundLimitMaximums,
  TPipelineRoundLimitSettings,
  TPipelineRoundLimitStopEffects
} from '../scopes/round/limits/pipeline-round-limits.types.js'
import type {
  TPipelineCycleGivenDocument,
  TPipelineCycleGivenDocumentDefinition,
  TPipelineGivenDocument
} from '../scopes/step/documents/pipeline-given-documents.types.js'
import type { TPipelineStepKind } from '../scopes/step/kinds/pipeline-step-kinds.types.js'
import type {
  TPipelineStepLimitMaximums,
  TPipelineStepLimitSettings,
  TPipelineStepLimitStopEffects
} from '../scopes/step/limits/pipeline-step-limits.types.js'

/** The limits of a step count each run of the step on its own. */
export type TPipelineStepPresetDefinition = {
  agentPresetName: string
  /** Texts that replace the default session tasks of the step, each for its rounds. A text names no file: it refers to the documents given to the session. */
  sessionTask?: Partial<TPipelineStepSessionTask>
  limits?: Partial<TPipelineStepLimitMaximums>
  limitStopEffects?: Partial<TPipelineStepLimitStopEffects>
}

export type TPipelineWorkStepPresetDefinition = TPipelineStepPresetDefinition & {
  /** The kind of the document that the step finishes as its result. */
  resultDocumentKind: TWrittenDocumentKind
}

export type TPipelineReviewStepPresetDefinition = TPipelineStepPresetDefinition

/** Every round of the cycle runs by this definition, and the limits of a round count each round on its own. */
export type TPipelineRoundPresetDefinition = {
  limits?: Partial<TPipelineRoundLimitMaximums>
  limitStopEffects?: Partial<TPipelineRoundLimitStopEffects>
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
  limits?: Partial<TPipelineCycleLimitMaximums>
  limitStopEffects?: Partial<TPipelineCycleLimitStopEffects>
  round: TPipelineRoundPresetDefinition
}

/** The cycles run in the order of the list, and a cycle starts when the cycle before it has finished its work. */
export type TPipelinePresetDefinition = {
  limits?: Partial<TPipelineLimitMaximums>
  limitStopEffects?: Partial<TPipelineLimitStopEffects>
  cycles: readonly TPipelineCyclePresetDefinition[]
}

export type TPipelineResultDocumentKindByStepKind = Readonly<
  Record<TPipelineStepKind, TWrittenDocumentKind>
>

/** What a session of the step is to do. It names no file: it refers to the documents given to the session, which an adapter lists with their descriptions. */
export type TPipelineStepSessionTask = {
  /** For a session in the first round of the cycle. */
  firstRound: string
  /** For a session in a later round, after the review of the previous round found problems. */
  laterRound: string
}

export type TPipelineStepPreset = {
  agentPresetName: string
  resultDocumentKind: TWrittenDocumentKind
  sessionTask: TPipelineStepSessionTask
  /** The documents that a session of the step gets, in the order of the list. */
  givenDocuments: readonly TPipelineGivenDocument[]
  /** Texts about the switched on limits of the pipeline, the cycle, the round and the step, in this order. An adapter gives them to every session of the step next to the instructions of its agent. */
  limitInstructions: readonly string[]
  limits: TPipelineStepLimitSettings
}

/** The steps of a round run in the order of the step kinds. */
export type TPipelineRoundPreset = {
  limits: TPipelineRoundLimitSettings
  steps: Readonly<Record<TPipelineStepKind, TPipelineStepPreset>>
}

export type TPipelineCyclePreset = {
  name: string
  limits: TPipelineCycleLimitSettings
  round: TPipelineRoundPreset
}

export type TPipelinePreset = {
  limits: TPipelineLimitSettings
  cycles: readonly TPipelineCyclePreset[]
}

export type TPipelinePresetByName = Readonly<Record<string, TPipelinePreset>>

export type TPipelineCyclePresetBuildParameters = {
  cycleDefinition: TPipelineCyclePresetDefinition
  earlierCycleDefinitions: readonly TPipelineCyclePresetDefinition[]
  upperScopeLimitInstructions: readonly string[]
  agentPresetByName: TAgentPresetByName
}

export type TPipelineRoundPresetBuildParameters = {
  cycleName: string
  roundDefinition: TPipelineRoundPresetDefinition
  cycleGivenDocuments: readonly TPipelineCycleGivenDocument[]
  upperScopeLimitInstructions: readonly string[]
  agentPresetByName: TAgentPresetByName
}

export type TPipelineStepPresetBuildParameters = {
  cycleName: string
  stepKind: TPipelineStepKind
  stepDefinition: TPipelineStepPresetDefinition
  resultDocumentKindByStepKind: TPipelineResultDocumentKindByStepKind
  cycleGivenDocuments: readonly TPipelineCycleGivenDocument[]
  upperScopeLimitInstructions: readonly string[]
  agentPresetByName: TAgentPresetByName
}
