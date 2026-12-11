import type { TAgentTool } from '../../../../agent/tools/agent-tools.types.js'

export type TPipelineStepKind =
  /** Does the work of the cycle and finishes the document that holds its result. */
  | 'work'
  /** Reviews the result of the work step of its round, finishes its findings on it and submits a verdict. */
  | 'review'

export type TAgentToolsByPipelineStepKind = Readonly<
  Record<TPipelineStepKind, readonly TAgentTool[]>
>
