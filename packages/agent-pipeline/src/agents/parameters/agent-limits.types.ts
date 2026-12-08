/** What a limit counts in a unit: a task, a session, a step or a tool call. */
export type TLimit =
  /** Time from the start of the unit. */
  | 'duration'
  /** Tokens of the unit, input and output together, cache reads and writes included. */
  | 'token-count'
  /** Input tokens that the unit sends to the model. */
  | 'input-token-count'
  /** Output tokens of the unit: of the model, thinking and tool inputs included, or of a tool. */
  | 'output-token-count'
  /** Money the unit spends, counted from its tokens at the price of the model and of the cache. */
  | 'cost'
  /** Units inside the unit: sessions of a task, steps of a session, tool calls of a step. */
  | 'unit-count'
  /** Identical units in a row, a sign that the work makes no progress. */
  | 'repeated-unit-count'
  /** Repeats of the unit after it failed. */
  | 'retry-count'
