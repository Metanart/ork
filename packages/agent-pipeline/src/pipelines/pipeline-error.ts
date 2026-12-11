import type { TPipelineErrorCode, TPipelineErrorDetails } from './pipeline-run.types.js'

export class PipelineError extends Error {
  readonly code: TPipelineErrorCode
  readonly details: TPipelineErrorDetails

  constructor(code: TPipelineErrorCode, message: string, details: TPipelineErrorDetails) {
    super(message)
    this.name = 'PipelineError'
    this.code = code
    this.details = details
  }
}
