import { FilesystemError } from '@mastra/core/workspace'

export class FinishedDocumentError extends FilesystemError {
  constructor(path: string) {
    super(
      `DOCUMENT_FINISHED: the document ${path} is finished and can no longer be changed`,
      'DOCUMENT_FINISHED',
      path
    )
    this.name = 'FinishedDocumentError'
  }
}
