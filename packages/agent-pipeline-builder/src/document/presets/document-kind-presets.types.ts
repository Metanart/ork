import type { TWrittenDocumentKind } from '../kinds/document-kinds.types.js'

export type TDocumentFormat = 'markdown'

export type TDocumentSection = {
  heading: string
  isRequired: boolean
  instructions: string
}

export type TDocumentKindForm = {
  purpose: string
  sections: readonly TDocumentSection[]
}

export type TDocumentKindForms = Readonly<Record<TWrittenDocumentKind, TDocumentKindForm>>

export type TDocumentKindFormDefinition = Partial<TDocumentKindForm>

export type TDocumentKindFormDefinitionByKind = Readonly<
  Partial<Record<TWrittenDocumentKind, TDocumentKindFormDefinition>>
>

export type TDocumentKindPreset = {
  kind: TWrittenDocumentKind
  format: TDocumentFormat
  purpose: string
  sections: readonly TDocumentSection[]
  template: string
}

export type TDocumentKindPresetByKind = Readonly<Record<TWrittenDocumentKind, TDocumentKindPreset>>
