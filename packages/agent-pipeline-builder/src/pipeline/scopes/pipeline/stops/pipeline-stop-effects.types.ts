import type { TPipelineCycleStopEffect } from '../../cycle/stops/pipeline-cycle-stop-effects.types.js'

export type TPipelineStopEffect =
  | TPipelineCycleStopEffect
  /** Lets the running cycle finish and starts no next one. */
  | 'end-after-cycle'
