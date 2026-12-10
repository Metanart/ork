import type { TCommonContinuationHandler } from '../../../../shared/handlers/handlers.types.js'

export type TPipelineContinuationHandler =
  | TCommonContinuationHandler
  /** Continues the stopped step of the pipeline from where it stopped. */
  | 'resume'
