import type { TPipelineStepStopEffect } from '../../step/stops/pipeline-step-stop-effects.types.js'

export type TPipelineRoundStopEffect =
  | TPipelineStepStopEffect
  /** Lets the running step of the pipeline finish and starts no next one. */
  | 'end-after-pipeline-step'
