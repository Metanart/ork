import type { TCommonLimit } from '../../../../shared/limits/limits.types.js'

export type TAgentSessionStepLimit =
  | TCommonLimit
  /** Tool calls that the model makes in the answer of the step. */
  | 'tool-call-count'
  /** Input tokens that the model call of the step receives: the size of its context. */
  | 'input-token-count'
  /** Output tokens of the model call of the step, thinking and tool inputs included. */
  | 'output-token-count'

export type TAgentSessionStepLimitInstructions = Readonly<Record<TAgentSessionStepLimit, string>>
