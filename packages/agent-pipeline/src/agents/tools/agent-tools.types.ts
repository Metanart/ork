import type {
  TAgentPreset,
  TAgentToolPreset,
  TDocumentKindPresetByKind,
  TWrittenDocumentKind
} from '@metanart/agent-pipeline-builder'

export type TCreateFinishDocumentToolOptions = {
  readonly toolPreset: TAgentToolPreset
  readonly writtenDocumentKinds: readonly TWrittenDocumentKind[]
  readonly documentKindPresetByKind: TDocumentKindPresetByKind
}

export type TCreateSubmitVerdictToolOptions = {
  readonly toolPreset: TAgentToolPreset
}

export type TCreateAgentToolsOptions = {
  readonly agentPresetName: string
  readonly agentPreset: TAgentPreset
  readonly documentKindPresetByKind: TDocumentKindPresetByKind
}
