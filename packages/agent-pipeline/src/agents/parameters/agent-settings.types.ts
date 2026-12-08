import type { TAgentEffort } from '../agent-definition.types.js'

export type TAgentSettings = {
  /** How much the model thinks before it answers. */
  readonly effort?: TAgentEffort
  /** Tools the model may call in the step. */
  readonly activeToolNames?: readonly string[]
  /** Token budget the model itself sees and plans by, sent as the Anthropic task budget. */
  readonly taskBudgetTokenCount?: number
}
