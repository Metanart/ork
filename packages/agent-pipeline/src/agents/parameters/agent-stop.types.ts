export type TAgentStopCause =
  /** A limit was reached. */
  | 'limit'
  /** A human stopped the work. */
  | 'user'
  /** Another script stopped the work. */
  | 'script'
  /** An agent stopped the work. */
  | 'agent'

export type TAgentStopMode =
  /** Pauses the scope and keeps it ready to resume from the same point. */
  | 'pause'
  /** Stops the scope. */
  | 'stop'
