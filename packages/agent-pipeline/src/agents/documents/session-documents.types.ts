import type {
  TDocumentKindPreset,
  TDocumentKindPresetByKind,
  TWrittenDocumentKind
} from '@metanart/agent-pipeline-builder'

export type TOpenSessionDocumentsOptions = {
  readonly sessionDirectory: string
  readonly writtenDocumentKinds: readonly TWrittenDocumentKind[]
  readonly documentKindPresetByKind: TDocumentKindPresetByKind
}

export type TFinishSessionDocumentOptions = {
  readonly sessionDirectory: string
  readonly documentKindPreset: TDocumentKindPreset
}

export type TSessionDocumentsFilesystemOptions = {
  readonly sessionDirectory: string
  readonly writtenDocumentKinds: readonly TWrittenDocumentKind[]
}

export type TReadFinishedDocumentKindsOptions = {
  readonly sessionDirectory: string
  readonly writtenDocumentKinds: readonly TWrittenDocumentKind[]
}
