export type TAgentDocumentSection = {
  readonly heading: string
  readonly guidance: string
}

export type TAgentDocumentForm = {
  readonly sections: readonly TAgentDocumentSection[]
  readonly maxCharacterCount: number
}
