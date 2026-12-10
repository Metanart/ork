import type { TCommonStopEffect } from '../../../../shared/stops/stops.types.js'

export type TPipelineWorkflowStopEffect =
  | TCommonStopEffect
  /** Lets the running step of the pipeline finish and starts no next one. */
  | 'end-after-pipeline-step'
  /** Does not start the next step of the pipeline and lets the steps after it go on. */
  | 'skip-pipeline-step'
