import type { TTaskFolderErrorCode, TTaskFolderErrorDetails } from './task-folder.types.js'

export class TaskFolderError extends Error {
  readonly code: TTaskFolderErrorCode
  readonly details: TTaskFolderErrorDetails

  constructor(code: TTaskFolderErrorCode, message: string, details: TTaskFolderErrorDetails) {
    super(message)
    this.name = 'TaskFolderError'
    this.code = code
    this.details = details
  }
}
