/** Most model calls in one session. */
export type TStepCountLimit = {
  readonly scope: 'session'
  readonly effect: 'stop-between-steps'
  readonly maxSteps: number
}

/** Most tokens of all steps of the session together, cache reads and writes included. */
export type TTokenCountLimit = {
  readonly scope: 'session'
  readonly effect: 'stop-between-steps'
  readonly maxTokenCount: number
}

/** Most time from the start of the session. */
export type TSessionDurationLimit = {
  readonly scope: 'session'
  readonly effect: 'immediate-stop' | 'stop-between-steps'
  readonly maxMilliseconds: number
}

/** Most money the session may spend, counted from its tokens at the price of the model and of the cache. */
export type TCostLimit = {
  readonly scope: 'session'
  readonly effect: 'stop-between-steps'
  readonly maxDollars: number
}

/** Most tool calls in the session, of all tools together. */
export type TToolCallCountLimit = {
  readonly scope: 'session'
  readonly effect: 'fail-tool-call' | 'stop-between-steps'
  readonly maxCount: number
}

/** Most calls of each named tool in the session. */
export type TToolCallCountByToolLimit = {
  readonly scope: 'session'
  readonly effect: 'fail-tool-call' | 'stop-between-steps'
  readonly maxCountByTool: Readonly<Record<string, number>>
}

/** Most input tokens that one step may send to the model: the context of the session at that step. */
export type TContextTokenCountLimit = {
  readonly scope: 'step'
  readonly effect: 'stop-between-steps'
  readonly maxTokenCount: number
}

/** Most identical tool calls in a row, a sign that the session makes no progress. */
export type TRepeatedToolCallLimit = {
  readonly scope: 'session'
  readonly effect: 'fail-tool-call' | 'stop-between-steps'
  readonly maxRepeatCount: number
}

/** Most output tokens of one model call, thinking and tool inputs included. */
export type TOutputTokenCountLimit = {
  readonly scope: 'step'
  readonly effect: 'cut-model-call'
  readonly maxTokenCount: number
}

/** Most time of one model call. */
export type TRequestDurationLimit = {
  readonly scope: 'step'
  readonly effect: 'fail-model-call'
  readonly maxMilliseconds: number
}

/** Most repeats of a model call that failed, before the failure ends the session. */
export type TRetryCountLimit = {
  readonly scope: 'step'
  readonly effect: 'fail-model-call'
  readonly maxRetryCount: number
}

/** Most tokens of the result of one tool call that the model sees. */
export type TToolOutputTokenCountLimit = {
  readonly scope: 'step'
  readonly effect: 'cut-tool-output'
  readonly maxTokenCount: number
}

/** Most time of one tool call. */
export type TToolDurationLimit = {
  readonly scope: 'step'
  readonly effect: 'fail-tool-call'
  readonly maxMilliseconds: number
}

export type TSessionLimits = {
  readonly stepCount?: TStepCountLimit
  readonly tokenCount?: TTokenCountLimit
  readonly duration?: TSessionDurationLimit
  readonly cost?: TCostLimit
  readonly toolCallCount?: TToolCallCountLimit
  readonly toolCallCountByTool?: TToolCallCountByToolLimit
  readonly repeatedToolCall?: TRepeatedToolCallLimit
}

export type TSessionStepLimits = {
  readonly contextTokenCount?: TContextTokenCountLimit
  readonly outputTokenCount?: TOutputTokenCountLimit
  readonly requestDuration?: TRequestDurationLimit
  readonly retryCount?: TRetryCountLimit
  readonly toolOutputTokenCount?: TToolOutputTokenCountLimit
  readonly toolDuration?: TToolDurationLimit
}
