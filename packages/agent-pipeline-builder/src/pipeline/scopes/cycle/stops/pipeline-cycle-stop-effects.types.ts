import type { TPipelineRoundStopEffect } from '../../round/stops/pipeline-round-stop-effects.types.js'

export type TPipelineCycleStopEffect =
  | TPipelineRoundStopEffect
  /** Lets the running round finish and starts no next one. */
  | 'end-after-round'
