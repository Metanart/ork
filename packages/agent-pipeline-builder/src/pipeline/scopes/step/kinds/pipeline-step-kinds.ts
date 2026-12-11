import type { TPipelineStepKind } from './pipeline-step-kinds.types.js'

export const PIPELINE_STEP_KINDS = [
  'work',
  'review'
] as const satisfies readonly TPipelineStepKind[]
