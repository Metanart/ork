import type { TDocumentKindPreset, TDocumentSection } from './document-kind-presets.types.js'

const LINE_SEPARATOR = '\n'
const OPTIONAL_SECTION_MARK = ' (only when it applies)'

function buildDocumentSectionLine(section: TDocumentSection): string {
  const optionalSectionMark = section.isRequired ? '' : OPTIONAL_SECTION_MARK

  return '- "' + section.heading + '"' + optionalSectionMark + ': ' + section.instructions
}

export function buildDocumentKindInstructions(documentKindPreset: TDocumentKindPreset): string {
  const { kind, purpose, sections } = documentKindPreset
  const documentKindLine = 'Document "' + kind + '". ' + purpose

  if (sections.length === 0) {
    return documentKindLine
  }

  return [documentKindLine + ' Sections:', ...sections.map(buildDocumentSectionLine)].join(
    LINE_SEPARATOR
  )
}
