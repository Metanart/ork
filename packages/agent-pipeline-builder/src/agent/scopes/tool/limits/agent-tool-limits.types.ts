import type { TCommonLimit } from '../../../../shared/limits/limits.types.js'

export type TAgentToolLimit =
  | TCommonLimit
  /** Tokens of the result that the tool returns to the model. */
  | 'tool-result-token-count'

export type TAgentToolLimitInstructions = Readonly<Record<TAgentToolLimit, string>>
