import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import type { TWrittenDocumentKind } from '../kinds/document-kinds.types.js'

import type { TDocumentSection } from './document-kind-presets.types.js'

const LINE_BREAK_PATTERN = /[\r\n]/

function isSingleLineWithText(sectionHeading: string): boolean {
  return sectionHeading.trim() !== '' && !LINE_BREAK_PATTERN.test(sectionHeading)
}

export function assertDocumentSectionHeadings(
  documentKind: TWrittenDocumentKind,
  sections: readonly TDocumentSection[]
): void {
  const seenSectionHeadings = new Set<string>()

  for (const { heading: sectionHeading } of sections) {
    if (!isSingleLineWithText(sectionHeading) || seenSectionHeadings.has(sectionHeading)) {
      throw new AgentPipelineBuilderError({
        code: 'invalid-document-kind-form',
        message:
          'The heading of a section is one line with text, and a document kind has it only once.',
        details: { documentKind, sectionHeading }
      })
    }

    seenSectionHeadings.add(sectionHeading)
  }
}
