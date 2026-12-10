import { FilesystemError } from '@mastra/core/workspace'

import type { TWrittenDocumentKind } from '@metanart/agent-pipeline-builder'

import { formatDocumentMountPath } from './session-document-paths.js'

export class DocumentFinishedError extends FilesystemError {
  constructor(documentKind: TWrittenDocumentKind) {
    super(
      'The document "' + documentKind + '" is finished and can no longer be changed.',
      'DOCUMENT_FINISHED',
      formatDocumentMountPath(documentKind)
    )
    this.name = 'DocumentFinishedError'
  }
}
