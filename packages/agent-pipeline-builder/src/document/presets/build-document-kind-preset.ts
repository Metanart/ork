import { AgentPipelineBuilderError } from '../../errors/agent-pipeline-builder-error.js'
import { buildErrorProblems } from '../../errors/build-error-problems.js'
import type { TWrittenDocumentKind } from '../kinds/document-kinds.types.js'

import { DEFAULT_DOCUMENT_KIND_FORMS } from './document-kind-forms.js'
import { documentKindFormDefinitionSchema } from './document-kind-presets.schemas.js'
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

function assertDocumentKindFormDefinition(
  documentKind: TWrittenDocumentKind,
  documentKindFormDefinition: TDocumentKindFormDefinition
): void {
  const parseResult = documentKindFormDefinitionSchema.safeParse(documentKindFormDefinition)

  if (parseResult.success) {
    return
  }

  throw new AgentPipelineBuilderError({
    code: 'invalid-document-kind-form',
    message: 'The form of the document kind has values that the builder does not accept.',
    details: { documentKind },
    problems: buildErrorProblems(parseResult.error.issues)
  })
}

export function buildDocumentKindPreset(
  documentKind: TWrittenDocumentKind,
  documentKindFormDefinition: TDocumentKindFormDefinition = {}
): TDocumentKindPreset {
  assertDocumentKindFormDefinition(documentKind, documentKindFormDefinition)

  const { purpose, sections }: TDocumentKindForm = {
    ...DEFAULT_DOCUMENT_KIND_FORMS[documentKind],
    ...documentKindFormDefinition
  }

  return {
    kind: documentKind,
    format: 'markdown',
    purpose,
    sections,
    template: buildDocumentTemplate(sections)
  }
}
