import type { TAgentEffort } from './agent-definition.types.js'

export type TSessionLimits = {
  /** Most model calls in one session. The session ends after the last one. */
  readonly maxSteps?: number
  /** Most tokens of all steps of the session together, cache reads and writes included. */
  readonly maxTokenCount?: number
  /** Most time from the start of the session until it is aborted. */
  readonly maxDurationMilliseconds?: number
  /** Most money the session may spend, counted from its tokens at the price of the model and of the cache. */
  readonly maxCostDollars?: number
  /** Most tool calls in the session, of all tools together. */
  readonly maxToolCallCount?: number
  /** Most calls of each named tool in the session. */
  readonly maxToolCallCountByTool?: Readonly<Record<string, number>>
  /** Most input tokens that one step may send to the model: the context of the session at that step. */
  readonly maxContextTokenCount?: number
  /** Most identical tool calls in a row before the session is stopped as making no progress. */
  readonly maxRepeatedToolCallCount?: number
  /** Token budget the model itself sees and plans by, sent as the Anthropic task budget. */
  readonly taskBudgetTokenCount?: number
}

export type TStepLimits = {
  /** Most output tokens of one model call, thinking and tool inputs included. */
  readonly maxOutputTokenCount?: number
  /** How much the model thinks before it answers. */
  readonly effort?: TAgentEffort
  /** Most time of one model call before it is aborted. */
  readonly maxRequestDurationMilliseconds?: number
  /** Most repeats of a model call that failed. */
  readonly maxRetryCount?: number
  /** Most tokens of the output of one tool call that the model sees. */
  readonly maxToolOutputTokenCount?: number
  /** Most time of one tool call before it is aborted. */
  readonly maxToolDurationMilliseconds?: number
  /** Tools the model may call in the step. */
  readonly activeToolNames?: readonly string[]
}
