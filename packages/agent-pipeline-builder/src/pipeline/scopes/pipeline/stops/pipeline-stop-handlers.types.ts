import type { TCommonStopContinuationHandler } from '../../../../shared/stops/stop-handlers.types.js'

export type TPipelineStopContinuationHandler =
  | TCommonStopContinuationHandler
  /** Continues the stopped step of the pipeline from where it stopped. */
  | 'resume'
