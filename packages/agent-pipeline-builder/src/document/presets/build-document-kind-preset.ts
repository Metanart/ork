import type { TWrittenDocumentKind } from '../kinds/document-kinds.types.js'

import { assertDocumentSectionHeadings } from './assert-document-section-headings.js'
import { DEFAULT_DOCUMENT_KIND_FORMS } from './document-kind-forms.js'
import type {
  TDocumentKindForm,
  TDocumentKindFormDefinition,
  TDocumentKindPreset,
  TDocumentSection
} from './document-kind-presets.types.js'

const SECTION_HEADING_PREFIX = '## '
const SECTION_SEPARATOR = '\n\n'
const TEMPLATE_END = '\n'
const EMPTY_TEMPLATE = ''

function buildDocumentTemplate(sections: readonly TDocumentSection[]): string {
  const requiredSectionHeadings = sections
    .filter((section) => section.isRequired)
    .map((section) => SECTION_HEADING_PREFIX + section.heading)

  if (requiredSectionHeadings.length === 0) {
    return EMPTY_TEMPLATE
  }

  return requiredSectionHeadings.join(SECTION_SEPARATOR) + TEMPLATE_END
}

export function buildDocumentKindPreset(
  documentKind: TWrittenDocumentKind,
  documentKindFormDefinition: TDocumentKindFormDefinition = {}
): TDocumentKindPreset {
  const { purpose, sections }: TDocumentKindForm = {
    ...DEFAULT_DOCUMENT_KIND_FORMS[documentKind],
    ...documentKindFormDefinition
  }

  assertDocumentSectionHeadings(documentKind, sections)

  return {
    kind: documentKind,
    format: 'markdown',
    purpose,
    sections,
    template: buildDocumentTemplate(sections)
  }
}
