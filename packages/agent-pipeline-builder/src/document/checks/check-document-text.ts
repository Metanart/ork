import type {
  TDocumentKindPreset,
  TDocumentSection
} from '../presets/document-kind-presets.types.js'

import type {
  TDocumentProblem,
  TDocumentProblemCode,
  TDocumentTextSection
} from './document-checks.types.js'

const LINE_BREAK_PATTERN = /\r?\n/
const SECTION_HEADING_MARK = '##'
const SECTION_HEADING_START_PATTERN = /^##[ \t]/
const CODE_FENCE_LINE_PATTERN = /^ {0,3}(`{3,}|~{3,})/

function readCodeFenceMark(line: string): string | null {
  return CODE_FENCE_LINE_PATTERN.exec(line)?.[1]?.charAt(0) ?? null
}

function readSectionHeading(line: string): string | null {
  return SECTION_HEADING_START_PATTERN.test(line)
    ? line.slice(SECTION_HEADING_MARK.length).trim()
    : null
}

function readDocumentTextSections(documentText: string): readonly TDocumentTextSection[] {
  const sections: TDocumentTextSection[] = []
  let openCodeFenceMark: string | null = null

  for (const line of documentText.split(LINE_BREAK_PATTERN)) {
    const codeFenceMark = readCodeFenceMark(line)
    const isInsideCodeBlock = openCodeFenceMark !== null

    if (isInsideCodeBlock && codeFenceMark === openCodeFenceMark) {
      openCodeFenceMark = null
    } else if (!isInsideCodeBlock && codeFenceMark !== null) {
      openCodeFenceMark = codeFenceMark
    }

    const sectionHeading = isInsideCodeBlock ? null : readSectionHeading(line)

    if (sectionHeading !== null) {
      sections.push({ heading: sectionHeading, hasText: false })
      continue
    }

    const lastSection = sections.at(-1)

    if (lastSection !== undefined && line.trim() !== '') {
      sections[sections.length - 1] = { ...lastSection, hasText: true }
    }
  }

  return sections
}

function buildDocumentProblemMessage(code: TDocumentProblemCode, sectionHeading: string): string {
  switch (code) {
    case 'section-missing':
      return 'The section "' + sectionHeading + '" is missing.'
    case 'section-empty':
      return 'The section "' + sectionHeading + '" is empty.'
    case 'section-repeated':
      return 'The section "' + sectionHeading + '" is in the document more than once.'
  }
}

function findDocumentProblemCode(
  section: TDocumentSection,
  textSections: readonly TDocumentTextSection[]
): TDocumentProblemCode | null {
  const sameHeadingTextSections = textSections.filter(
    (textSection) => textSection.heading === section.heading
  )
  const [textSection] = sameHeadingTextSections

  if (textSection === undefined) {
    return section.isRequired ? 'section-missing' : null
  }

  if (sameHeadingTextSections.length > 1) {
    return 'section-repeated'
  }

  return textSection.hasText ? null : 'section-empty'
}

export function checkDocumentText(
  documentKindPreset: TDocumentKindPreset,
  documentText: string
): readonly TDocumentProblem[] {
  const textSections = readDocumentTextSections(documentText)

  return documentKindPreset.sections.flatMap((section) => {
    const code = findDocumentProblemCode(section, textSections)

    if (code === null) {
      return []
    }

    return [
      {
        code,
        sectionHeading: section.heading,
        message: buildDocumentProblemMessage(code, section.heading)
      }
    ]
  })
}
