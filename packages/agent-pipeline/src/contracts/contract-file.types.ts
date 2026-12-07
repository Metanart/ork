export type TContractKind = 'report' | 'handover' | 'review'

export type TContractSection = {
  readonly heading: string
  readonly guidance: string
}

export type TContractFile = {
  readonly fileName: string
  readonly maxCharacterCount: number
  readonly sections: readonly TContractSection[]
}

export type TContractFileCheck = {
  readonly isValid: boolean
  readonly missingSections: readonly string[]
  readonly emptySections: readonly string[]
  readonly characterCount: number
  readonly maxCharacterCount: number
}
