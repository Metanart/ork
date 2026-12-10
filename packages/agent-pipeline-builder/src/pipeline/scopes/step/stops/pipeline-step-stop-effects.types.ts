import type { TCommonStopEffect } from '../../../../shared/stops/stops.types.js'

export type TPipelineStepStopEffect =
  | TCommonStopEffect
  /** Lets the running agent session of the step finish and starts no next one. */
  | 'end-after-agent-session'
