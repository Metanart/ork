export type TAgentUnfinishedDocument = {
  readonly path: string
  readonly guidance: string
}

export type TAgentDocumentTexts = {
  readonly unfinishedMark: string
  readonly unfinishedDocuments: (parameters: {
    readonly documents: readonly TAgentUnfinishedDocument[]
  }) => string
  readonly formsIntroduction: string
  readonly formTitle: (parameters: {
    readonly title: string
    readonly maxCharacterCount: number
  }) => string
}
