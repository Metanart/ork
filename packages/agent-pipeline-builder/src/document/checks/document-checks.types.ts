export type TDocumentProblemCode =
  /** A required section is not in the document. */
  | 'section-missing'
  /** A section is in the document, and there is no text under its heading. */
  | 'section-empty'
  /** The heading of a section is in the document more than once. */
  | 'section-repeated'

export type TDocumentProblem = {
  code: TDocumentProblemCode
  sectionHeading: string
  message: string
}

export type TDocumentTextSection = {
  heading: string
  hasText: boolean
}
