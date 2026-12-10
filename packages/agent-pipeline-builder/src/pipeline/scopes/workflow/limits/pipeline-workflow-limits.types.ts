import type { TCommonLimit } from '../../../../shared/limits/limits.types.js'

export type TPipelineWorkflowLimit =
  | TCommonLimit
  /** Runs of the steps of the pipeline, every repeat of a step in a cycle counted. */
  | 'pipeline-step-count'
  /** Agent sessions of the pipeline, in all its steps together. */
  | 'agent-session-count'

export type TPipelineWorkflowLimitInstructions = Readonly<Record<TPipelineWorkflowLimit, string>>
