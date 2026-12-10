import type { TCommonLimit } from '../../../../shared/limits/limits.types.js'

export type TAgentToolCallLimit =
  | TCommonLimit
  /** Tokens of the result that the tool returns to the model. */
  | 'tool-result-token-count'

export type TAgentToolCallLimitInstructions = Readonly<Record<TAgentToolCallLimit, string>>
