export type TCommonStopContinuationHandler =
  /** Starts the nested scope again from its preparation, with the same or other settings. */
  | 'retry'
  /** Hands the nested scope to whoever is above, a human or an agent, with its report and the cause of its end. */
  | 'escalate'

/**
 * A scope reacts to the end of its nested scope, unless the nested scope has finished its work.
 * The trigger says how the nested scope has ended, and an escalation passes it up unchanged.
 */
export type TStopHandlerTrigger =
  /** A stop has ended the nested scope, whichever scope the stop came from. */
  | 'after-stop'
  /** The nested scope has ended with an error. */
  | 'after-failure'
  /** The nested scope has ended by itself without its result, such as an agent session that the agent ended before it finished its documents. */
  | 'after-incomplete-end'

export type TStopHandlerRunCondition =
  /** Runs every time its trigger comes. */
  | 'always'
  /** Runs every time its trigger comes, while its repeat may still run: the handler itself when it is a repeat, else the nearest repeat after it in the list. */
  | 'repeats-remain'
  /** Runs only once the nearest repeat before it in the list has reached its maximum. */
  | 'repeats-exhausted'

export type TStopHandlerSetting<GHandler extends string> = {
  handler: GHandler
  runCondition: TStopHandlerRunCondition
}

/** A repeat: a handler that sends the nested scope back to work. A repeat does not run while the reacting scope is stopped itself. */
export type TRepeatStopHandlerSetting<GHandler extends string> = TStopHandlerSetting<GHandler> & {
  /** How many times the repeat may send the nested scope back to work. */
  maximumRepeatCount: number
}

export type TCommonStopHandlerSetting =
  TStopHandlerSetting<'escalate'> | TRepeatStopHandlerSetting<'retry'>

/**
 * The handlers of a trigger run one after another, in the order of the list.
 * When the list ends and no repeat has sent the nested scope back to work, the end passes up, as with an escalation.
 */
export type TStopHandlerSettings<GHandlerSetting> = Readonly<
  Record<TStopHandlerTrigger, readonly GHandlerSetting[]>
>

export type TStopHandlerPosition = {
  trigger: TStopHandlerTrigger
  handlerIndex: number
}
