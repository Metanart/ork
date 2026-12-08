/** How hard the effect of a limit acts on the work of a unit: a task, a session, a step or a tool call. */
export type TLimitEffectHardness =
  /** Loses the work in progress. */
  | 'hard'
  /** Keeps the work done and allows no more. */
  | 'firm'
  /** Takes away one unit and lets the rest go on. */
  | 'soft'

/** Effects that lose the work in progress. */
export type THardLimitEffect =
  /** Interrupts the unit in the middle of its work. */
  'interrupt-current'

/** Effects that keep the work done and allow no more. */
export type TFirmLimitEffect =
  /** Lets the running unit finish and starts no next one. */
  | 'end-after-current'
  /** Ends the output of the unit where it reaches the limit and keeps what came before. */
  | 'truncate-current'

/** Effects that take away one unit and let the rest go on. */
export type TSoftLimitEffect =
  /** Does not start the next unit and lets the units after it go on. */
  'skip-next'

export type TLimitEffectByHardness = {
  readonly hard: THardLimitEffect
  readonly firm: TFirmLimitEffect
  readonly soft: TSoftLimitEffect
}

/** What a limit does at the moment it is reached. */
export type TLimitEffect = TLimitEffectByHardness[TLimitEffectHardness]
