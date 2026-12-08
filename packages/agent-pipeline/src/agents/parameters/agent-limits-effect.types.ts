/** How hard the effect of a limit acts on the actions of the agent. */
export type TLimitEffectHardness =
  /** Interrupts an action in progress. */
  | 'hard'
  /** Lets the action in progress finish and allows no next action. */
  | 'firm'
  /** Changes one action and leaves the others. */
  | 'soft'

/** Effects that interrupt an action in progress. */
export type THardLimitEffect =
  /** Aborts the session at once, in the middle of a model call or of a tool call. */
  | 'immediate-stop'
  /** Cuts one answer of the model where it reaches the limit. */
  | 'cut-model-call'
  /** Fails one model call. */
  | 'fail-model-call'

/** Effects that let the action in progress finish and allow no next action. */
export type TFirmLimitEffect =
  /** Lets the running step finish and starts no next step. */
  'stop-between-steps'

/** Effects that change one action and leave the others. */
export type TSoftLimitEffect =
  /** Fails one tool call and gives the model an error as its result. */
  | 'fail-tool-call'
  /** Cuts the result of one tool call that the model sees. */
  | 'cut-tool-output'

export type TLimitEffectByHardness = {
  readonly hard: THardLimitEffect
  readonly firm: TFirmLimitEffect
  readonly soft: TSoftLimitEffect
}

/** What a limit does at the moment it is reached. */
export type TLimitEffect = TLimitEffectByHardness[TLimitEffectHardness]
