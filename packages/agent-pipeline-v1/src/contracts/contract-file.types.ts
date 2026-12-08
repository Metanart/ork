export type TContractSection = {
  readonly heading: string
  readonly guidance: string
}

export type TContractForm = {
  readonly sections: readonly TContractSection[]
  readonly maxCharacterCount: number
}

export type TContractFileCheck = {
  readonly isValid: boolean
  readonly missingSections: readonly string[]
  readonly emptySections: readonly string[]
  readonly characterCount: number
  readonly maxCharacterCount: number
}
