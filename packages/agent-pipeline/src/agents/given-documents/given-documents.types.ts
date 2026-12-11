export type TOpenGivenDocumentsOptions = {
  readonly sessionDirectory: string
  readonly givenDocumentPaths: readonly string[]
}

export type TGivenDocument = {
  readonly path: string
  /** What the document is. The agent is told it next to the file of the document. */
  readonly description: string
}
