export type TAgentHandler =
  /** Tells the scope ahead that it will be stopped, so it finishes its action and reports. */
  | 'warn-before-stop'
  /** Reminds the scope to update its handover, so that a stop of any kind loses at most one interval of work. */
  | 'update-checkpoint'
  /** Lets the running action finish within a grace period before the scope stops. */
  | 'let-running-action-finish'
  /** Drops an action that was cut before it was complete, instead of carrying it out. */
  | 'drop-incomplete-action'
  /** Records in the journal what stopped the scope, why and in which phase. */
  | 'record-stop'
  /** Lets the stopped scope write its report and handover from a reserved budget. */
  | 'write-handover'
  /** Writes the missing handover afterwards from the journal and the changes of the scope. */
  | 'reconstruct-handover'
  /** Checks whether the work of the scope is left consistent. */
  | 'check-consistency'
  /** Keeps what the scope did before the stop as its result. */
  | 'keep-partial-result'
  /** Drops what the scope did before the stop. */
  | 'discard-result'
  /** Returns the work to its last checkpoint. */
  | 'roll-back-to-checkpoint'
  /** Reverses with other actions the actions that a rollback cannot undo. */
  | 'compensate-actions'
  /** Continues the stopped scope from the phase where it stopped, with its own context. */
  | 'resume-current'
  /** Continues the stopped scope from the phase where it stopped, with a new instruction. */
  | 'resume-with-instruction'
  /** Starts a new scope from the handover and the journal of the stopped one. */
  | 'start-next-from-handover'
  /** Starts the scope again from its preparation, with the same or other settings. */
  | 'retry'
  /** Hands the scope to whoever is above it, a human or an agent, with its report and the cause of the stop. */
  | 'escalate'

export type TAgentHandlerTrigger =
  /** A limit reaches its warning threshold before the stop. */
  | 'threshold'
  /** A limit grows by a set amount, whether a stop comes or not. */
  | 'interval'
  /** The scope is stopped, and the phases it has left run. */
  | 'stop'
  /** The scope has ended after its stop. */
  | 'after-stop'
  /** The scope has ended with an error. */
  | 'after-failure'

export type TAgentHandlerRunCondition =
  /** Runs every time its trigger comes. */
  | 'always'
  /** Runs every time its trigger comes, while the retry has repeats left. */
  | 'retries-remain'
  /** Runs only once the retry before it in the list has no repeats left. */
  | 'retries-exhausted'
