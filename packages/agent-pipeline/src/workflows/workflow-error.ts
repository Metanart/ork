import type { TWorkflowErrorCode, TWorkflowErrorDetails } from './pipeline-workflow.types.js'

export class WorkflowError extends Error {
  readonly code: TWorkflowErrorCode
  readonly details: TWorkflowErrorDetails

  constructor(code: TWorkflowErrorCode, message: string, details: TWorkflowErrorDetails) {
    super(message)
    this.name = 'WorkflowError'
    this.code = code
    this.details = details
  }
}
