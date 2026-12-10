export type TStopCause =
  /** A limit was reached. */
  | 'limit'
  /** A human stopped the work. */
  | 'user'
  /** Another script stopped the work. */
  | 'script'
  /** An agent stopped the work. */
  | 'agent'

export type TStopMode =
  /** Pauses the scope and keeps it ready to resume from the same point. */
  | 'pause'
  /** Stops the scope. */
  | 'stop'

export type TStopEffectHardness =
  /** Loses the work in progress. */
  | 'hard'
  /** Keeps the work done and allows no more. */
  | 'firm'
  /** Takes away one scope and lets the rest go on. */
  | 'soft'

export type TCommonStopEffect =
  /** Interrupts the scope in the middle of its work. */
  'interrupt'

export type TInterruptStopEffectParameter =
  /** How long the running work of the scope may still go on before the interrupt cuts it off. */
  'gracePeriodMilliseconds'
