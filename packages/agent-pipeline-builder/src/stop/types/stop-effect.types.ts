export type TStopEffectHardness =
  /** Loses the work in progress. */
  | 'hard'
  /** Keeps the work done and allows no more. */
  | 'firm'
  /** Takes away one scope and lets the rest go on. */
  | 'soft'

export type THardStopEffect =
  /** Interrupts the scope in the middle of its work. */
  'interrupt-current'

export type TFirmStopEffect =
  /** Lets the running scope finish and starts no next one. */
  | 'end-after-current'
  /** Ends the output of the scope where it reaches the stop and keeps what came before. */
  | 'truncate-current'

export type TSoftStopEffect =
  /** Does not start the next scope and lets the scopes after it go on. */
  'skip-next'

export type TStopEffectByHardness = {
  readonly hard: THardStopEffect
  readonly firm: TFirmStopEffect
  readonly soft: TSoftStopEffect
}

export type TStopEffect = TStopEffectByHardness[TStopEffectHardness]
