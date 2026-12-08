export type TAgentWorkPhase =
  /** Gathers what the scope needs: its input, context, resources and settings. */
  | 'preparation'
  /** Checks whether the scope may start: its limits, budget and permissions. */
  | 'admission'
  /** The scope does its work: runs the scopes inside it or carries out its action. */
  | 'execution'
  /** The scope forms its result: an answer, a report, a handover or an output. */
  | 'completion'
  /** Records the result and the usage of the scope, hands the result to the scope above and releases its resources. Every scope goes through it, however it ends. */
  | 'closing'

export type TAgentWorkOutcome =
  /** Went through all its phases. */
  | 'finished'
  /** Was stopped before it finished. */
  | 'stopped'
  /** Never started because it was not admitted. */
  | 'skipped'
  /** Ended with an error. */
  | 'failed'

export type TAgentWorkStatus =
  /** Does the work of its phase. */
  | 'running'
  /** Waits for an outside event and goes on by itself when it comes. */
  | 'waiting'
  /** Was paused between the scopes inside it and goes on only when it is resumed. */
  | 'paused'
  /** Went through its closing and will not go on. */
  | 'ended'
