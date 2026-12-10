export type TCommonLimit =
  /** Time from the start of the scope. */
  | 'duration'
  /** Tokens of the scope, input and output together, cache reads and writes included. */
  | 'token-count'
  /** Money the scope spends, counted from its tokens at the price of the model and of the cache. */
  | 'cost'

export type TLimitUnit = 'millisecond' | 'token' | 'microdollar' | 'count'

export type TLimitSetting = {
  maximum: number
  unit: TLimitUnit
}
