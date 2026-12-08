export type TAgentLimit =
  /** Time from the start of the scope. */
  | 'duration'
  /** Tokens of the scope, input and output together, cache reads and writes included. */
  | 'token-count'
  /** Input tokens that the scope sends to the model. */
  | 'input-token-count'
  /** Output tokens of the scope: of the model, thinking and tool inputs included, or of a tool. */
  | 'output-token-count'
  /** Money the scope spends, counted from its tokens at the price of the model and of the cache. */
  | 'cost'
  /** Scopes inside the scope: sessions of a task, steps of a session, tool calls of a step. */
  | 'nested-scope-count'
  /** Identical scopes in a row, a sign that the work makes no progress. */
  | 'repeated-scope-count'
  /** Repeats of the scope after it failed. */
  | 'retry-count'

export type TAgentLimitUnit = 'millisecond' | 'token' | 'microdollar' | 'count'

export type TAgentLimitDetails = {
  readonly unit: TAgentLimitUnit
  readonly description: string
}
