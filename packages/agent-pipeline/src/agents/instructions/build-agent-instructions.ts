import type { TAgentPreset, TWrittenDocumentKind } from '@metanart/agent-pipeline-builder'

import { formatDocumentMountPath } from '../documents/session-document-paths.js'
import { FINISH_DOCUMENT_TOOL_NAME } from '../tools/agent-tool-names.js'

function formatDocumentLocation(documentKind: TWrittenDocumentKind): string {
  return '"' + documentKind + '" at ' + formatDocumentMountPath(documentKind)
}

function formatDocumentLocationInstructions(
  writtenDocumentKinds: readonly TWrittenDocumentKind[]
): string {
  return [
    'Your documents are files: ' +
      writtenDocumentKinds.map(formatDocumentLocation).join(', ') +
      '.',
    'Each file already has the headings of its required sections.',
    'Write a document into its file, and finish it with the tool "' +
      FINISH_DOCUMENT_TOOL_NAME +
      '" when it is complete.'
  ].join(' ')
}

export function buildAgentInstructions({
  instructions,
  writtenDocumentKinds
}: TAgentPreset): string {
  if (writtenDocumentKinds.length === 0) {
    return instructions
  }
  return instructions + '\n\n' + formatDocumentLocationInstructions(writtenDocumentKinds)
}
