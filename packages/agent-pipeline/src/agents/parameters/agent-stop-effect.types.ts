export type TAgentStopEffectHardness =
  /** Loses the work in progress. */
  | 'hard'
  /** Keeps the work done and allows no more. */
  | 'firm'
  /** Takes away one scope and lets the rest go on. */
  | 'soft'

export type THardAgentStopEffect =
  /** Interrupts the scope in the middle of its work. */
  'interrupt-current'

export type TFirmAgentStopEffect =
  /** Lets the running scope finish and starts no next one. */
  | 'end-after-current'
  /** Ends the output of the scope where it reaches the stop and keeps what came before. */
  | 'truncate-current'

export type TSoftAgentStopEffect =
  /** Does not start the next scope and lets the scopes after it go on. */
  'skip-next'

export type TAgentStopEffectByHardness = {
  readonly hard: THardAgentStopEffect
  readonly firm: TFirmAgentStopEffect
  readonly soft: TSoftAgentStopEffect
}

export type TAgentStopEffect = TAgentStopEffectByHardness[TAgentStopEffectHardness]
