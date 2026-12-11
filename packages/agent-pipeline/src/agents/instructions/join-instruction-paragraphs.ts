const PARAGRAPH_SEPARATOR = '\n\n'

export function joinInstructionParagraphs(paragraphs: readonly string[]): string {
  return paragraphs.filter((paragraph) => paragraph !== '').join(PARAGRAPH_SEPARATOR)
}
