import type { TCommonLimit } from '../../../../shared/limits/limits.types.js'

export type TPipelineLimit =
  | TCommonLimit
  /** Runs of the steps of the pipeline, every repeat of a step in a cycle counted. */
  | 'pipeline-step-count'
  /** Agent sessions of the pipeline, in all its steps together. */
  | 'agent-session-count'

export type TPipelineLimitInstructions = Readonly<Record<TPipelineLimit, string>>
